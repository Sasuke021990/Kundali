"""Build the public app.

Run with ``uvicorn --factory jyotish_api.public.app:from_env``.

No request body, place text or birth detail is ever logged.
"""

from __future__ import annotations

import logging
import threading
import time
import traceback

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from starlette.concurrency import run_in_threadpool
from starlette.exceptions import HTTPException

from ephemeris import EphemerisUnavailableError
from jyotish_api.public.errors import (
    INTERNAL_MESSAGE,
    UNAVAILABLE_MESSAGE,
    ApiError,
    error_response,
    from_validation,
)
from jyotish_api.public import routes_calc, routes_places
from jyotish_api.public.limits import Limiter, address_key
from jyotish_api.public.models import Envelope, ErrorBody, Strict
from jyotish_api.public.places import PlaceStore
from jyotish_api.public.settings import Settings
from jyotish_api.public.tokens import issue, verify
from jyotish_api.public.versions import versions

MAX_BODY_BYTES = 65536
INSTALL_PATH = "/v1/install"
# Requests per minute.
PER_ADDRESS = 300
PER_INSTALL = 60
INSTALLS_PER_ADDRESS = 30
PER_ROUTE = {"/v1/place/resolve": 10, "/v1/forecast": 10, "/v1/places/search": 60}
# A token is free to mint, so a route's per-install budget alone binds nobody: an
# address also gets a route budget, of this many installs' worth. It is the ratio
# of PER_ADDRESS to PER_INSTALL, so a few people on one shared address (a home, a
# carrier's NAT) still each get their full per-install budget.
ROUTE_INSTALLS_PER_ADDRESS = PER_ADDRESS // PER_INSTALL
log = logging.getLogger("jyotish.public")
_now = time.time


class Install(Strict):
    token: str
    expires_at: int


def _version_tuple(text: str) -> tuple[int, int, int]:
    parts = [int(part) for part in text.split(".")[:3]]
    major, minor, patch = (*parts, 0, 0, 0)[:3]
    return major, minor, patch


def _frames(exc: BaseException) -> str:
    """Where it failed, without the message: messages can quote birth details."""
    return " <- ".join(
        f"{frame.filename}:{frame.lineno} {frame.name}"
        for frame in reversed(traceback.extract_tb(exc.__traceback__))
    )


class Gate:
    """Outermost layer: version, limit, token and size checks, crashes, one log line.

    Crashes are answered here and not re-raised, because the server's own
    traceback logging would print exception messages.
    """

    def __init__(self, app, settings: Settings) -> None:
        self.app = app
        self.settings = settings
        self.minimum = _version_tuple(settings.min_app_version)
        self.limiter = Limiter(settings.limits_path, settings.token_secret)

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        started = time.perf_counter()
        status = [500]
        sent = [False]

        async def tracked_send(message):
            if message["type"] == "http.response.start":
                status[0] = message["status"]
                sent[0] = True
            await send(message)

        try:
            refusal, body_receive = await self._admit(scope, receive)
            if refusal is not None:
                await error_response(refusal)(scope, receive, tracked_send)
            else:
                await self.app(scope, body_receive, tracked_send)
        except Exception as exc:
            log.error("crash %s at %s", type(exc).__name__, _frames(exc))
            if not sent[0]:
                if isinstance(exc, EphemerisUnavailableError):
                    # A server that is not set up yet: worth retrying later,
                    # and the file's path stays in the log.
                    crash = ApiError("UNAVAILABLE", UNAVAILABLE_MESSAGE, status=503)
                else:
                    crash = ApiError("INTERNAL", INTERNAL_MESSAGE, status=500)
                await error_response(crash)(scope, receive, tracked_send)
        finally:
            route = scope.get("route")
            log.info(
                "%s %d %.0fms",
                getattr(route, "path", "unmatched"),
                status[0],
                (time.perf_counter() - started) * 1000,
            )

    def _install_id(self, headers: dict[bytes, bytes]) -> str | None:
        scheme, _, token = headers.get(b"authorization", b"").decode("latin-1").partition(" ")
        if scheme.lower() != "bearer":
            return None
        return verify(self.settings.token_secret, token.strip(), time.time())

    async def _over_limit(self, buckets: list[tuple[str, int]]) -> ApiError | None:
        for key, limit in buckets:
            wait = await run_in_threadpool(self.limiter.hit, key, limit, _now())
            if wait is not None:
                message = "Too many requests. Try again shortly."
                return ApiError("RATE_LIMITED", message, status=429, retry_after=wait)
        return None

    async def _check_caller(self, scope, headers) -> ApiError | None:
        """Rate limits and the install token, for every ``/v1`` request."""
        path = scope["path"]
        # The proxy is the only source of this address; see deploy/nginx.conf.
        address = scope["client"][0] if scope.get("client") else "unknown"
        limited = address not in self.settings.limit_exempt_ips
        caller = address_key(address)
        if limited:
            refusal = await self._over_limit([(f"ip:{caller}", PER_ADDRESS)])
            if refusal:
                return refusal
        if path == INSTALL_PATH:
            if not limited:
                return None
            return await self._over_limit([(f"new:{caller}", INSTALLS_PER_ADDRESS)])
        install_id = self._install_id(headers)
        if install_id is None:
            return ApiError("UNAUTHORIZED", "A valid install token is required.", status=401)
        if not limited:
            return None
        buckets = [(f"install:{install_id}", PER_INSTALL)]
        if path in PER_ROUTE:
            buckets.append((f"{path}:{install_id}", PER_ROUTE[path]))
            buckets.append((f"{path}:ip:{caller}", PER_ROUTE[path] * ROUTE_INSTALLS_PER_ADDRESS))
        return await self._over_limit(buckets)

    async def _admit(self, scope, receive):
        """Return a refusal, or a ``receive`` that replays the measured body."""
        headers = {key.lower(): value for key, value in scope["headers"]}
        versioned = scope["path"].startswith("/v1/")
        claimed = headers.get(b"x-app-version")
        if claimed is None and versioned and self.minimum > (0, 0, 0):
            # Every build of the app sends it; without it the floor is skipped.
            return ApiError("INVALID_INPUT", "The X-App-Version header is required."), receive
        if claimed is not None and versioned:
            try:
                found = _version_tuple(claimed.decode("ascii"))
            except ValueError:
                return ApiError("INVALID_INPUT", "Invalid X-App-Version header."), receive
            if found < self.minimum:
                message = "Update the app to continue."
                return ApiError("UPDATE_REQUIRED", message, status=426), receive

        if versioned:
            refusal = await self._check_caller(scope, headers)
            if refusal is not None:
                return refusal, receive

        body = bytearray()
        more = True
        while more:
            message = await receive()
            if message["type"] != "http.request":
                break
            body += message.get("body", b"")
            more = message.get("more_body", False)
            if len(body) > MAX_BODY_BYTES:
                message = f"The request is over {MAX_BODY_BYTES} bytes."
                return ApiError("BODY_TOO_LARGE", message, status=413), receive

        pending = [{"type": "http.request", "body": bytes(body), "more_body": False}]

        async def replay():
            return pending.pop() if pending else await receive()

        return None, replay


def create_app(settings: Settings) -> FastAPI:
    if not log.handlers:
        log.addHandler(logging.StreamHandler())
        log.setLevel(logging.INFO)

    app = FastAPI(title="Jyotish API", version="1", docs_url=None, redoc_url=None, openapi_url=None)
    app.state.settings = settings
    app.state.forecast_slots = threading.BoundedSemaphore(settings.forecast_slots)
    app.state.places = PlaceStore(settings.places_path)
    app.add_middleware(Gate, settings=settings)

    @app.exception_handler(ApiError)
    async def api_error(_request: Request, exc: ApiError):
        return error_response(exc)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(_request: Request, exc: RequestValidationError):
        return error_response(from_validation(exc.errors()))

    @app.exception_handler(HTTPException)
    async def http_error(_request: Request, exc: HTTPException):
        code = {404: "NOT_FOUND", 405: "METHOD_NOT_ALLOWED"}.get(exc.status_code, "INVALID_INPUT")
        return error_response(ApiError(code, str(exc.detail), status=exc.status_code))

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post(
        INSTALL_PATH,
        response_model=Envelope[Install],
        responses={status: {"model": ErrorBody} for status in (400, 426, 429, 500, 503)},
    )
    def install() -> dict:
        token, expires_at = issue(settings.token_secret, time.time())
        return {"result": {"token": token, "expires_at": expires_at}, "versions": versions()}

    app.include_router(routes_calc.router)
    app.include_router(routes_places.router)
    _describe_real_errors(app)
    return app


def _describe_real_errors(app: FastAPI) -> None:
    """Make the schema match the server: no 422, and a token on /v1 routes."""
    generate = app.openapi

    def openapi() -> dict:
        schema = generate()
        for path, operations in schema["paths"].items():
            for operation in operations.values():
                operation["responses"].pop("422", None)
                if path.startswith("/v1/") and path != INSTALL_PATH:
                    operation["security"] = [{"installToken": []}]
        for name in ("HTTPValidationError", "ValidationError"):
            schema["components"]["schemas"].pop(name, None)
        schema["components"]["securitySchemes"] = {
            "installToken": {"type": "http", "scheme": "bearer"}
        }
        return schema

    app.openapi = openapi


def from_env() -> FastAPI:
    settings = Settings.from_env()
    if not settings.places_path.is_file():
        raise RuntimeError(
            f"Place database {settings.places_path} is missing. Run scripts/build_places.py."
        )
    return create_app(settings)
