"""Every failure the public API reports, with a machine-readable code."""

from __future__ import annotations

from fastapi.responses import JSONResponse

from kundli import AmbiguousTimeError, NonexistentTimeError

INTERNAL_MESSAGE = "Something went wrong."
UNAVAILABLE_MESSAGE = "The service is not ready. Try again later."


class ApiError(Exception):
    def __init__(
        self,
        code: str,
        message: str,
        status: int = 400,
        details: dict | None = None,
        retry_after: int | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status = status
        self.details = details or {}
        self.retry_after = retry_after


def error_response(error: ApiError) -> JSONResponse:
    headers = {}
    if error.retry_after is not None:
        headers["Retry-After"] = str(error.retry_after)
    return JSONResponse(
        {"error": {"code": error.code, "message": error.message, "details": error.details}},
        status_code=error.status,
        headers=headers,
    )


def from_engine(exc: ValueError) -> ApiError:
    """Turn an engine rejection into a code the app can act on."""
    if isinstance(exc, AmbiguousTimeError):
        details = {"offsets_minutes": list(exc.offsets_minutes)}
        return ApiError("AMBIGUOUS_TIME", str(exc), details=details)
    if isinstance(exc, NonexistentTimeError):
        return ApiError("NONEXISTENT_TIME", str(exc))
    return ApiError("INVALID_INPUT", str(exc))


def from_validation(errors: list[dict]) -> ApiError:
    """Name the fields that failed. Submitted values are never repeated."""
    if any(item.get("type") == "json_invalid" for item in errors):
        return ApiError("INVALID_INPUT", "The request body is not valid JSON.")
    fields: list[str] = []
    for item in errors:
        parts = [str(part) for part in item.get("loc", ()) if part != "body"]
        name = ".".join(parts)[:80] or "body"
        if name not in fields:
            fields.append(name)
    listed = ", ".join(fields[:5])
    if any(name.split(".")[0].endswith("_chart") for name in fields):
        return ApiError("INVALID_CHART", f"The saved chart is not valid: {listed}.")
    return ApiError("INVALID_INPUT", f"Invalid value for: {listed}.")
