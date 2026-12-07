# Stage 0B Backend Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A public `/v1` backend that the mobile app can call safely: our own place search, calculations from coordinates, typed responses with error codes, install tokens, rate limits and a locked-down production image.

**Architecture:** A new FastAPI app in `jyotish_api/public/` sits beside the existing API. It calls the same engine and `jyotish_api/service.py`, never looks anything up outside the server, and is the only thing in the production image. The existing routes, MCP servers, web app and `Dockerfile` keep working for local use.

**Tech Stack:** Python 3.12, FastAPI, Pydantic v2, SQLite (places and rate counters), GeoNames data, Skyfield, nginx.

**Spec:** `docs/mobile-app-design.md` (sections 5 to 9)

## Decisions this plan adds to the spec

| # | Decision | Why |
|---|---|---|
| P1 | Public app is separate from `jyotish_api/main.py`. | Closed CORS and no lookups without breaking local tools or the web app. |
| P2 | Install tokens are signed and stateless (HMAC). The server keeps no table of install IDs. | Stores less than D24 allows; a token expires 90 days after issue and the app re-issues. |
| P3 | Rate counters live in a SQLite file shared by all workers. | In-memory counters would multiply the limit by the worker count. |
| P4 | Place search is `POST`, never `GET`. | Place text must not reach proxy logs (spec section 7). |
| P5 | Every successful response is `{"result": ..., "versions": ...}`. | One place for the version keys the app caches on. |
| P6 | Compatibility fields are `person1_chart` (groom role) and `person2_chart` (bride role). | Matches D18. |
| P7 | `/v1/install` allows 30 per minute per IP. The spec gives no value. | Stops token farming without blocking many phones behind one carrier address. |

## Global Constraints

- Public routes are under `/v1`; changes within `/v1` are additive only.
- No external lookups in production: no Nominatim, no Open-Meteo.
- Unknown elevation uses 0 m and sets `elevation_assumed: true`.
- Birth date from `1900-01-01`, never in the future. Target dates run from birth to `2149-12-31`.
- Public forecast: at most 90 days, no per-day Panchanga.
- Request body cap: 65536 bytes.
- Limits per minute: 60 per install, 300 per IP, 10 for place resolve and for forecast, 60 for place search. Over a limit: HTTP 429 with `Retry-After`.
- Request bodies, place text and birth details are never logged. The server stores no birth data.
- Rate counters are deleted after 24 hours. Proxy logs are kept at most 14 days.
- No CORS headers from the public app.
- `pyswisseph` must not appear in requirements or any image.
- Do not widen a test tolerance. Do not edit `tests/reference/jhora.json`.
- Tests use no network. Run them with:
  `MSYS_NO_PATHCONV=1 docker run --rm --network none -v "$(pwd -W):/app" jyotish-dev python -m pytest -q -p no:cacheprovider <paths>`
- Base branch: `main`. Commit after every task with the session's attribution trailer.
- Downloads need the user's yes first: GeoNames files (about 31 MB), the base image and Python packages for the production image.

## Needed from the user (does not block Tasks 1 to 12)

1. **Real birthplaces** for the coverage check: 30 to 100 lines of `state,place`, villages included (Task 8).
2. **A book or table** for the rules Jagannatha Hora does not settle (Task 13, blocks the Stage 0B exit).

## Review Focus

1. Place typed in Kannada or Hindi script, or with an old name (`Hubli` for `Hubballi`): it is found, and vowel signs are not stripped. (Task 7)
2. A client forging `X-Forwarded-For`, or all users appearing as the proxy's address: limits apply to the real client. (Tasks 10 and 11)
3. A saved chart sent back damaged (missing field, text for a number, `NaN`, Moon sign 99): 400 `INVALID_CHART`, never 500. (Task 5)
4. A crash while handling a birth: the log shows no date, time, coordinates or place. (Task 3)
5. Today at a polar place with no sunrise: a normal 200 answer that says so. (Task 6)

## File map

| File | Responsibility |
|---|---|
| `kundli.py`, `panchanga.py`, `ephemeris.py` | Engine changes: coordinates in, typed errors, offline switch |
| `jyotish_api/public/app.py` | `create_app`, middleware, error handlers, health |
| `jyotish_api/public/settings.py` | Environment settings |
| `jyotish_api/public/errors.py` | Error codes and mapping from engine errors |
| `jyotish_api/public/versions.py` | Version keys |
| `jyotish_api/public/models.py` | Request and response models |
| `jyotish_api/public/routes_calc.py` | Eight calculation routes |
| `jyotish_api/public/places.py` | Read-only place store |
| `jyotish_api/public/routes_places.py` | Place routes |
| `jyotish_api/public/tokens.py`, `limits.py` | Install tokens, rate counters |
| `scripts/fetch_geonames.py`, `build_places.py`, `check_coverage.py`, `load_test.py`, `export_openapi.py` | Tooling |
| `Dockerfile.public`, `requirements-public.txt`, `deploy/` | Production |

---

# Part A: calculation API

### Task 1: Chart from coordinates, offset override, typed time errors

**Files:** Modify `kundli.py`, `ephemeris.py`; Test `tests/test_coordinates.py`, `tests/test_ephemeris.py`

**Interfaces — Produces:**
- `kundli.AmbiguousTimeError(ValueError)` with `offsets_minutes: tuple[int, int]` (earlier first)
- `kundli.NonexistentTimeError(ValueError)`
- `kundli.compute_chart_at(dob: str, tob: str, *, latitude: float, longitude: float, timezone_name: str, elevation_m: float, place_name: str = "", utc_offset_minutes: int | None = None, elevation_assumed: bool = False) -> ChartData`
- `ephemeris.EphemerisUnavailableError(RuntimeError)` for a missing kernel
- An empty `place_name` is stored as `"<latitude>, <longitude>"`, because later features require a non-empty `metadata.location`
- Chart metadata from `compute_chart_at` adds `coordinates.elevation_m`, `elevation_assumed`, `utc_offset_minutes` (the offset actually used). Charts from `compute_chart` are unchanged.

- [ ] **Step 1: Write the failing tests**

```python
def chart_at(case, **extra):
    return kundli_as_dict(compute_chart_at(
        case["dob"], case["tob"], latitude=case["latitude"], longitude=case["longitude"],
        timezone_name=case["timezone"], elevation_m=case["elevation_m"], **extra))

def test_coordinates_give_the_same_chart_as_a_place_name(baseline, offline_geocoder):
    case = baseline["charts"][0]
    by_name = get_kundli_json(case["dob"], case["tob"], case["id"])
    by_point = chart_at(case)
    assert by_point["planets"] == by_name["planets"]
    assert by_point["lagna"] == by_name["lagna"]
    assert by_point["metadata"]["coordinates"]["elevation_m"] == case["elevation_m"]
    assert by_point["metadata"]["utc_offset_minutes"] == 330
    assert "utc_offset_minutes" not in by_name["metadata"]

def test_offset_override_moves_only_the_birth_instant(baseline):
    case = baseline["charts"][0]
    moved = chart_at(case, utc_offset_minutes=291)
    assert moved["metadata"]["utc_datetime"] == "1990-04-02T01:39:00+00:00"
    assert moved["metadata"]["timezone"] == "Asia/Kolkata"

@pytest.mark.parametrize("tob,error", [("01:30", AmbiguousTimeError), ("02:30", NonexistentTimeError)])
def test_clock_changes_raise_typed_errors(tob, error):
    dob = "2021-11-07" if error is AmbiguousTimeError else "2021-03-14"
    with pytest.raises(error) as raised:
        compute_chart_at(dob, tob, latitude=40.7128, longitude=-74.006,
                         timezone_name="America/New_York", elevation_m=10)
    if error is AmbiguousTimeError:
        assert raised.value.offsets_minutes == (-240, -300)

def test_an_override_settles_a_repeated_time():
    chart = compute_chart_at("2021-11-07", "01:30", latitude=40.7128, longitude=-74.006,
                             timezone_name="America/New_York", elevation_m=10, utc_offset_minutes=-300)
    assert chart.birth.utc_datetime.isoformat() == "2021-11-07T06:30:00+00:00"
```

Change `test_missing_kernel_names_the_fetch_script` to expect `EphemerisUnavailableError`, and assert it is not a `ValueError`.

- [ ] **Step 2: Run** `tests/test_coordinates.py tests/test_ephemeris.py`. Expected: FAIL, `compute_chart_at` cannot be imported.
- [ ] **Step 3: Implement.** `_localize_birth` takes `utc_offset_minutes` (-840 to 840) and, when given, uses a fixed offset for the birth instant only. `compute_chart` geocodes, then shares the calculation with `compute_chart_at`. The new `ChartData` fields default to `None`/`False`; `kundli_as_dict` writes the new keys only when `elevation_m` is not `None`. Error messages keep their current wording.
- [ ] **Step 4: Run the whole suite.** Expected: all pass.
- [ ] **Step 5: Commit** `feat: calculate a chart from coordinates and a known offset`

### Task 2: A server path with no drawing library, no geocoder and no lookups

**Files:** Modify `kundli.py`, `panchanga.py`; Test `tests/test_server_path.py`

**Interfaces — Produces:**
- `generate_forecast_window(natal_chart, start_date_str, days=30, time_str="09:00", *, include_panchanga: bool = True)`
- `kundli.ExternalLookupDisabled(RuntimeError)`, raised by `_geocode_location` and `panchanga._elevation_m` when `JYOTISH_OFFLINE=1`
- `matplotlib` and `geopy` are imported only inside the functions that use them
- One cached `TimezoneFinder` per process

- [ ] **Step 1: Write the failing tests**

```python
def test_engine_import_loads_no_drawing_or_geocoding_library():
    code = ("import sys, jyotish_api.service; "
            "print([m for m in ('matplotlib', 'geopy') if m in sys.modules])")
    assert subprocess.check_output([sys.executable, "-c", code], text=True).strip() == "[]"

def test_png_chart_still_renders(offline_geocoder, tmp_path):
    path = generate_kundli_chart("1990-04-02", "06:30", "gadag", str(tmp_path / "k.png"))
    assert Path(path).stat().st_size > 10_000

def test_forecast_without_panchanga_needs_no_sunrise_or_elevation(baseline, monkeypatch):
    monkeypatch.setattr("panchanga._elevation_m", fail)   # fail() raises AssertionError
    monkeypatch.setattr(ephemeris, "sun_event", fail)
    result = generate_forecast_window(baseline["charts"][0]["chart"], "2027-01-01", days=3,
                                      include_panchanga=False)
    assert [("daily_panchanga" in row) for row in result["timeline"]] == [False, False, False]

@pytest.mark.parametrize("call", [lambda: kundli._geocode_location("Hubli"),
                                  lambda: panchanga._elevation_m(1.25, 2.5)])
def test_offline_switch_blocks_outside_lookups(monkeypatch, call):
    monkeypatch.setenv("JYOTISH_OFFLINE", "1")
    with pytest.raises(kundli.ExternalLookupDisabled):
        call()
```

- [ ] **Step 2: Run** `tests/test_server_path.py`. Expected: FAIL.
- [ ] **Step 3: Implement.** Keep matplotlib type names under `if TYPE_CHECKING:`. `include_panchanga=False` skips both `limb_instants` and the daily call.
- [ ] **Step 4: Run the whole suite.** Expected: all pass.
- [ ] **Step 5: Commit** `refactor: keep drawing and outside lookups off the server path`

### Task 3: Public app skeleton

**Files:** Create `jyotish_api/public/{__init__,app,settings,errors,versions}.py`; Test `tests/public/test_app.py`, `tests/public/conftest.py`

**Interfaces — Produces:**
- `Settings` dataclass with `from_env()`: `token_secret: str`, `places_path: Path`, `limits_path: Path`, `min_app_version: str = "0.0.0"`, `forecast_slots: int = 2`, `limit_exempt_ips: frozenset[str]`
- `create_app(settings: Settings) -> FastAPI`. No `docs_url`, no CORS middleware.
- `errors.ApiError(code: str, message: str, status: int = 400, details: dict | None = None, retry_after: int | None = None)`
- Error body `{"error": {"code": str, "message": str, "details": {}}}`
- Codes: `INVALID_INPUT`, `INVALID_CHART`, `DATE_OUT_OF_RANGE`, `AMBIGUOUS_TIME`, `NONEXISTENT_TIME` (400); `UNAUTHORIZED` (401); `BODY_TOO_LARGE` (413); `UPDATE_REQUIRED` (426); `RATE_LIMITED`, `BUSY` (429); `INTERNAL` (500)
- `versions.versions() -> {"api": "1", "engine": "1.0.0", "ephemeris": "de440s", "tzdata": <installed tzdata version>}`
- Test fixture `client` (a `TestClient` over `create_app` with temporary paths); app tests register a throwaway route to trigger errors

- [ ] **Step 1: Write the failing tests**

```python
def test_health_is_open(client):
    assert client.get("/health").json() == {"status": "ok"}

def test_no_cors_headers(client):
    response = client.get("/health", headers={"Origin": "https://example.com"})
    assert "access-control-allow-origin" not in response.headers

def test_body_over_64_kb_is_refused(client):
    response = client.post("/v1/echo", content=b"x" * 65537, headers={"content-type": "application/json"})
    assert (response.status_code, response.json()["error"]["code"]) == (413, "BODY_TOO_LARGE")

def test_old_app_is_told_to_update(client_min_2):   # min_app_version="2.0.0"
    response = client_min_2.post("/v1/echo", json={}, headers={"X-App-Version": "1.9.9"})
    assert (response.status_code, response.json()["error"]["code"]) == (426, "UPDATE_REQUIRED")

def test_validation_errors_name_the_field_and_hide_the_value(client):
    body = client.post("/v1/echo", json={"days": "secret-1990-04-02"}).json()["error"]
    assert body["code"] == "INVALID_INPUT" and "days" in body["message"]
    assert "secret" not in json.dumps(body)

def test_a_crash_logs_no_personal_data(client, caplog):
    response = client.post("/v1/crash", json={})   # raises RuntimeError("born 1990-04-02 at 15.4298")
    assert response.json()["error"] == {"code": "INTERNAL", "message": "Something went wrong.", "details": {}}
    assert "1990-04-02" not in caplog.text and "15.4298" not in caplog.text
    assert "RuntimeError" in caplog.text
```

- [ ] **Step 2: Run** `tests/public`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement.** Crash logs carry the exception type and stack frames without the message. One log line per request: route template, status, milliseconds. A missing or short (under 32 characters) token secret stops startup. The body cap counts the bytes received, not only `Content-Length`.
- [ ] **Step 4: Run** `tests/public`. Expected: all pass.
- [ ] **Step 5: Commit** `feat: public API skeleton with error codes`

### Task 4: `POST /v1/kundli/chart`

**Files:** Create `jyotish_api/public/models.py`, `routes_calc.py`; Test `tests/public/test_chart.py`

**Interfaces — Consumes:** `compute_chart_at`, `kundli_as_dict`, `ApiError`, `versions()`
**Produces:**
- `ChartRequest`: `dob`, `tob`, `latitude` (-90..90), `longitude` (-180..180), `elevation_m: float | None` (-500..9000), `timezone: str`, `place_name: str = ""` (max 200), `utc_offset_minutes: int | None`
- `NatalChart`: model of the whole chart, `extra="forbid"`, no NaN or infinity, sign numbers 1..12, nine named grahas, a timezone that exists
- `Envelope[T]`: `result: T`, `versions: Versions`
- `errors.from_engine(exc: Exception) -> ApiError`

- [ ] **Step 1: Write the failing tests**

```python
def test_chart_returns_exactly_what_the_engine_computes(client, gadag_request, gadag_engine_chart):
    body = client.post("/v1/kundli/chart", json=gadag_request).json()
    assert body["result"] == gadag_engine_chart          # a model that drops a field fails here
    assert body["versions"]["api"] == "1"

def test_unknown_elevation_is_assumed_sea_level(client, gadag_request):
    result = client.post("/v1/kundli/chart", json={**gadag_request, "elevation_m": None}).json()["result"]
    assert (result["metadata"]["coordinates"]["elevation_m"], result["metadata"]["elevation_assumed"]) == (0.0, True)

@pytest.mark.parametrize("change,code", [
    ({"dob": "1899-12-31"}, "DATE_OUT_OF_RANGE"),
    ({"dob": "2100-01-01"}, "DATE_OUT_OF_RANGE"),
    ({"timezone": "Mars/Base"}, "INVALID_INPUT"),
    ({"tob": "25:00"}, "INVALID_INPUT"),
    ({"dob": "2021-11-07", "tob": "01:30", "timezone": "America/New_York"}, "AMBIGUOUS_TIME"),
    ({"dob": "2021-03-14", "tob": "02:30", "timezone": "America/New_York"}, "NONEXISTENT_TIME"),
])
def test_bad_birth_details(client, gadag_request, change, code):
    response = client.post("/v1/kundli/chart", json={**gadag_request, **change})
    assert (response.status_code, response.json()["error"]["code"]) == (400, code)
    if code == "AMBIGUOUS_TIME":
        assert response.json()["error"]["details"]["offsets_minutes"] == [-240, -300]

def test_mixed_places_at_once_do_not_cross(client, all_chart_requests):
    one_by_one = [client.post("/v1/kundli/chart", json=r).json()["result"] for r in all_chart_requests * 3]
    with ThreadPoolExecutor(8) as pool:
        together = list(pool.map(lambda r: client.post("/v1/kundli/chart", json=r).json()["result"],
                                 all_chart_requests * 3))
    assert together == one_by_one
```

- [ ] **Step 2: Run** `tests/public/test_chart.py`. Expected: FAIL with 404.
- [ ] **Step 3: Implement.** "Future" means later than the current date at UTC+14.
- [ ] **Step 4: Run** `tests/public`. Expected: all pass.
- [ ] **Step 5: Commit** `feat: v1 chart route with typed response`

### Task 5: Routes that take a saved chart

**Files:** Modify `models.py`, `routes_calc.py`; Test `tests/public/test_from_chart.py`

**Interfaces — Consumes:** `NatalChart`, `Envelope`, the `build_*` functions in `jyotish_api/service.py`
**Produces:**
- `POST /v1/timing` `{natal_chart, target_date, target_time="12:00"}`
- `POST /v1/ashtakavarga` `{natal_chart, target_date?, target_time="12:00"}`
- `POST /v1/saturn-cycles` `{natal_chart, as_of_date, as_of_time="09:00"}`
- `POST /v1/navamsha` `{natal_chart}`
- `POST /v1/compatibility` `{person1_chart, person2_chart}`
- A response model for each, `extra="forbid"`

- [ ] **Step 1: Write the failing tests.** One parametrised test per route asserting `body["result"] == build_x(...)` for the same input, plus:

```python
@pytest.mark.parametrize("damage", [
    lambda c: c.pop("planets"),
    lambda c: c["planets"]["Moon"].update(sign_number=99),
    lambda c: c["planets"]["Moon"].update(total_degree="east"),
    lambda c: c["metadata"]["coordinates"].update(latitude=float("nan")),
    lambda c: c["metadata"].update(timezone="Mars/Base"),
])
def test_damaged_saved_chart_is_a_400(client, chart, damage):
    damage(chart)
    response = client.post("/v1/navamsha", content=json.dumps({"natal_chart": chart}),
                           headers={"content-type": "application/json"})
    assert (response.status_code, response.json()["error"]["code"]) == (400, "INVALID_CHART")

def test_target_before_birth(client, chart):
    response = client.post("/v1/timing", json={"natal_chart": chart, "target_date": "1980-01-01"})
    assert response.json()["error"]["code"] == "DATE_OUT_OF_RANGE"
```

- [ ] **Step 2: Run.** Expected: FAIL with 404.
- [ ] **Step 3: Implement.** Any validation failure under a `*_chart` field maps to `INVALID_CHART`.
- [ ] **Step 4: Run** `tests/public`. Expected: all pass.
- [ ] **Step 5: Commit** `feat: v1 routes that read a saved chart`

### Task 6: Panchanga, forecast and the schema snapshot

**Files:** Modify `models.py`, `routes_calc.py`, `panchanga.py`; Create `scripts/export_openapi.py`, `jyotish_api/public/openapi.v1.json`; Test `tests/public/test_today_future.py`, `tests/public/test_schema.py`

**Interfaces — Produces:**
- `panchanga.NoSunriseError(ValueError)` for a day without sunrise or sunset
- `POST /v1/panchanga` `{date, at_time?, latitude, longitude, elevation_m?, timezone}` → result `{place, daily_panchanga | null, reason_code | null, elevation_assumed}`; `reason_code` is `"NO_SUNRISE"`
- `POST /v1/forecast` `{natal_chart, start_date, days=30, time="09:00"}`, `days` 1..90, calls the engine with `include_panchanga=False`
- `export_openapi.py` writes the schema of `create_app` with sorted keys

- [ ] **Step 1: Write the failing tests**

```python
def test_polar_night_is_an_answer_not_an_error(client):
    response = client.post("/v1/panchanga", json={"date": "2026-12-21", "latitude": 78.22,
        "longitude": 15.65, "elevation_m": 10, "timezone": "Arctic/Longyearbyen"})
    result = response.json()["result"]
    assert (response.status_code, result["daily_panchanga"], result["reason_code"]) == (200, None, "NO_SUNRISE")

def test_forecast_cap(client, chart):
    ok = client.post("/v1/forecast", json={"natal_chart": chart, "start_date": "2027-01-01", "days": 90})
    over = client.post("/v1/forecast", json={"natal_chart": chart, "start_date": "2027-01-01", "days": 91})
    assert len(ok.json()["result"]["timeline"]) == 90
    assert over.json()["error"]["code"] == "INVALID_INPUT"

def test_forecast_says_busy_when_all_slots_are_taken(client_one_slot, chart):  # forecast_slots=1
    # hold the slot with a patched build that waits on an Event, then request again
    assert (second.status_code, second.json()["error"]["code"], second.headers["Retry-After"]) == (429, "BUSY", "5")

@pytest.mark.parametrize("path,body,status", [
    ("/v1/forecast", {"start_date": "2149-10-03", "days": 90}, 200),   # ends 2149-12-31
    ("/v1/forecast", {"start_date": "2149-10-04", "days": 90}, 400),
    ("/v1/panchanga", {"date": "2150-01-01", "latitude": 15.43, "longitude": 75.63, "timezone": "Asia/Kolkata"}, 400),
])
def test_last_supported_date(client, chart, path, body, status):
    if path == "/v1/forecast":
        body = {"natal_chart": chart, **body}
    response = client.post(path, json=body)
    assert response.status_code == status
    if status == 400:
        assert response.json()["error"]["code"] == "DATE_OUT_OF_RANGE"

def test_schema_matches_the_committed_copy():
    committed = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    assert export_openapi.schema() == committed, "run scripts/export_openapi.py and review the diff"
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** `/v1/panchanga` equals `build_panchanga` output for a normal day and always passes an elevation (0.0 when unknown). Its date runs from 1900-01-01 to 2149-12-31. Generate and commit `openapi.v1.json`.
- [ ] **Step 4: Run** the whole suite. Expected: all pass.
- [ ] **Step 5: Commit** `feat: v1 panchanga and forecast routes`

---

# Part B: places

### Task 7: Place database and store

**Files:** Create `scripts/fetch_geonames.py`, `scripts/build_places.py`, `jyotish_api/public/places.py`, `tests/places/fixtures/{IN.txt,cities500.txt,admin1CodesASCII.txt,admin2Codes.txt}`; Modify `.gitignore`, `.dockerignore`, `THIRD_PARTY_NOTICES.md`; Test `tests/places/test_places.py`

**Interfaces — Produces:**
- `fetch_geonames.py` saves the four files from `https://download.geonames.org/export/dump/` into `data/geonames/` (git-ignored). **Ask the user before running it.**
- `build_places.build(source_dir: Path, out: Path) -> None`. Output `data/places.sqlite`, git-ignored.
- `places.normalise(text: str) -> str`: casefold, trim, collapse spaces, strip accents from Latin letters only
- `places.PlaceStore(path)` with `states(country: str)`, `search(country: str, state: str | None, query: str, district: str | None = None, offset: int = 0, limit: int = 20) -> tuple[list[Candidate], int]`, `at(latitude: float, longitude: float) -> Located`
- `Candidate`: `id, name, district, state, country, latitude, longitude, elevation_m, elevation_assumed, timezone, near: {name, distance_km} | None`
- `Located`: `elevation_m, elevation_assumed, timezone`

Rules: India comes from `IN.txt`, every other country from `cities500.txt`. Keep feature class `P`; drop `PPLH`, `PPLQ`, `PPLW`. Search matches the start of the name, ASCII name or any alternate name. `dem` of `-9999` means unknown elevation. "Large town" is population 100000 or more. `at` takes elevation from the nearest place within 25 km, otherwise 0 m assumed.

- [ ] **Step 1: Write fixtures** (19 tab-separated columns for places): Hubli with alternate names `Hubballi,हुबली,ಹುಬ್ಬಳ್ಳಿ`; two villages both named `Hosur` in different districts of Karnataka; Dharwad with population 200000; one `PPLQ` row; one London row in `cities500.txt`; one Indian row repeated in `cities500.txt`.
- [ ] **Step 2: Write the failing tests**

```python
@pytest.mark.parametrize("query", ["hubli", "HUBBALL", "ಹುಬ್ಬಳ್ಳಿ", "हुबली", "  Hubli  "])
def test_finds_a_town_by_any_name(store, query):
    found, total = store.search("IN", "19", query)
    assert [c.name for c in found] == ["Hubli"] and total == 1

def test_indian_vowel_signs_survive_normalising():
    assert normalise("हुबली") == "हुबली" and normalise("Māyā") == "maya"

def test_same_named_villages_are_told_apart(store):
    found, total = store.search("IN", "19", "hosur")
    assert total == 2 and len({c.district for c in found}) == 2
    assert all(c.near.name == "Dharwad" for c in found)

def test_paging_reaches_every_match(store):
    assert store.search("IN", "19", "hosur", offset=1, limit=1)[1] == 2

def test_abandoned_places_and_duplicates_are_left_out(store): ...   # PPLQ absent; repeated row once

def test_point_far_from_anywhere_assumes_sea_level(store):
    spot = store.at(0.0, -140.0)
    assert (spot.elevation_m, spot.elevation_assumed) == (0.0, True) and spot.timezone
```

- [ ] **Step 3: Run.** Expected: FAIL, module not found.
- [ ] **Step 4: Implement.** Names table indexed on the normalised key; prefix search as a range query. `state` is the GeoNames admin1 code. Add the GeoNames (CC BY 4.0) and timezonefinder data (ODbL) notices.
- [ ] **Step 5: Run.** Expected: all pass.
- [ ] **Step 6: With the user's yes, fetch and build the real data.** Record the file size, row count and build time. Check that `Hubli`, `Gadag` and `Dharwad` are found in state Karnataka.
- [ ] **Step 7: Commit** `feat: local place database from GeoNames`

### Task 8: Place routes and the coverage check

**Files:** Create `jyotish_api/public/routes_places.py`, `scripts/check_coverage.py`, `tests/places/birthplaces.example.csv`; Test `tests/places/test_routes.py`

**Interfaces — Consumes:** `PlaceStore` **Produces:**
- `GET /v1/places/states?country=IN` → `[{code, name}]`
- `POST /v1/places/search` `{country, state?, query (3..100), district?, offset=0}` → `{candidates, total}`
- `POST /v1/place/resolve` either `{country, state?, city}` → `{candidates, total}`, or `{latitude, longitude}` → `{location: Located}`
- `check_coverage.py <csv> <places.sqlite>` prints each missing line and `found N of M (P%)`. State names, not codes, in the CSV.

- [ ] **Step 1: Write the failing tests:** found and not-found search (empty list, 200); query of 2 characters → `INVALID_INPUT`; `resolve` with both forms or neither → `INVALID_INPUT`; `client.get("/v1/places/search?query=hubli")` → 405; coverage script on the example CSV against the fixture database prints `found 2 of 3`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**, then regenerate `openapi.v1.json`.
- [ ] **Step 4: Run** the whole suite. Expected: all pass.
- [ ] **Step 5:** If the user has supplied `tests/places/birthplaces.csv` (git-ignored: it is personal data), run the coverage check on the real database and report every miss.
- [ ] **Step 6: Commit** `feat: v1 place routes and coverage check`

---

# Part C: protect and ship

### Task 9: Install tokens

**Files:** Create `jyotish_api/public/tokens.py`; Modify `app.py`; Test `tests/public/test_tokens.py`

**Interfaces — Produces:**
- `issue(secret: str, now: float) -> tuple[str, int]` (token, expiry as Unix seconds; 90 days)
- `verify(secret: str, token: str, now: float) -> str | None` (install ID)
- `POST /v1/install` → `{"token", "expires_at"}`; every other `/v1` route needs `Authorization: Bearer <token>`
- Existing public tests send a token through the `client` fixture

- [ ] **Step 1: Write the failing tests:** no header, wrong secret, edited ID, and a token one second past expiry each give 401 `UNAUTHORIZED`; a fresh token works; `/health` and `/v1/install` need none; two installs get different IDs.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** with HMAC-SHA256 and `hmac.compare_digest`, then regenerate `openapi.v1.json`.
- [ ] **Step 4: Run** `tests/public tests/places`. Expected: all pass.
- [ ] **Step 5: Commit** `feat: anonymous install tokens`

### Task 10: Rate limits

**Files:** Create `jyotish_api/public/limits.py`; Modify `app.py`; Test `tests/public/test_limits.py`

**Interfaces — Produces:**
- `Limiter(path: Path, secret: str)` with `hit(key: str, limit: int, now: float, window: int = 60) -> int | None` (seconds to wait when over). Keys are stored hashed. Rows older than 24 hours are deleted.
- Buckets: install 60; IP 300; resolve and forecast 10 (per install); search 60 (per install); `/v1/install` 30 (per IP)
- Client address is `request.client.host`. The app never reads `X-Forwarded-For` itself.

- [ ] **Step 1: Write the failing tests**

```python
def test_eleventh_forecast_in_a_minute_waits(client, chart, clock):
    replies = [forecast(client, chart) for _ in range(11)]
    assert [r.status_code for r in replies] == [200] * 10 + [429]
    assert 1 <= int(replies[-1].headers["Retry-After"]) <= 60
    clock.advance(60)
    assert forecast(client, chart).status_code == 200

def test_new_tokens_do_not_escape_the_address_limit(client, clock): ...   # 300 calls over many installs, then 429

def test_forged_forwarded_header_changes_nothing(client, clock): ...      # same bucket with varying X-Forwarded-For

def test_exempt_address_is_not_limited(client_exempt, chart): ...

def test_two_limiters_on_one_file_share_counts(tmp_path):
    first, second = Limiter(tmp_path / "l.db", SECRET), Limiter(tmp_path / "l.db", SECRET)
    assert first.hit("k", 1, now=0) is None and second.hit("k", 1, now=1) > 0

def test_old_counters_are_deleted_and_keys_are_not_readable(tmp_path): ...
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** fixed windows in SQLite (WAL mode).
- [ ] **Step 4: Run** the whole suite. Expected: all pass.
- [ ] **Step 5: Commit** `feat: per-install and per-address rate limits`

### Task 11: Production image, proxy and CI

**Files:** Create `Dockerfile.public`, `requirements-public.txt`, `deploy/{compose.yml,nginx.conf,logrotate.conf,README.md}`, `.github/workflows/ci.yml`; Modify `README.md`; Test `tests/test_production.py`

**Requirements:**
- Base image `python:3.12-slim-bookworm` pinned by digest (`docker buildx imagetools inspect`).
- `requirements-public.txt` pins every package with `==`, taken from a clean install: no `mcp`, `matplotlib`, `geopy` or `pyswisseph`.
- Image copies only the engine modules, `ephemeris.py`, `jyotish_api/__init__.py`, `service.py`, `public/`, the ephemeris file, the Saturn table, `places.sqlite` and notices. No `mcp_servers`, no `main.py`, no web files.
- Runs as a non-root user. `JYOTISH_OFFLINE=1`, `PYTHONTZPATH=""`. `uvicorn --no-access-log --proxy-headers --forwarded-allow-ips` set to the proxy only.
- nginx: TLS with HSTS, `client_max_body_size 64k`, **sets** `X-Forwarded-For` to `$remote_addr` (never appends), coarse per-IP `limit_req`, log format without bodies or query strings. logrotate keeps 14 days.
- `deploy/README.md` says how to read error rate, latency and 429 count from the request log lines.
- CI: fetch ephemeris, install, `pytest`, `pip-audit -r requirements-public.txt`. It runs only once pushed.

- [ ] **Step 1: Write the failing test** that reads the files: every requirement line has `==`; the four banned packages are absent; `Dockerfile.public` has `@sha256:`, a `USER` line that is not root, and no `mcp_servers`; `nginx.conf` has `proxy_set_header X-Forwarded-For $remote_addr;`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Write the files.**
- [ ] **Step 4: With the user's yes, build the image and prove it works offline:** start it with `--network none`, then from inside call `/health`, issue a token, search `hubli`, and calculate a chart. Expected: all 200.
- [ ] **Step 5: Run** the whole suite. Expected: all pass.
- [ ] **Step 6: Commit** `build: production image for the public API`

### Task 12: Load test

**Files:** Create `scripts/load_test.py`; Modify `deploy/README.md`

**Interfaces — Produces:** `load_test.py --base-url URL --seconds 60 --rps 10 --forecasts 2`, standard library only. Mixes panchanga and chart requests at the given rate while the forecasts run continuously. Prints p50, p95 and errors per route. Exit code 1 when panchanga p95 is 1 s or more, chart p95 is 3 s or more, or any request fails.

- [ ] **Step 1: Write the script**, with a test that `percentile([1..100], 95) == 95` and that a failing threshold exits 1.
- [ ] **Step 2: Run** it against the local container with the test address exempt, for 1, 2 and 4 workers. Record the numbers and set the worker count in `deploy/compose.yml` from them.
- [ ] **Step 3: Commit** `test: load test and measured worker count`

A local run is not the staging run the spec asks for. Repeat it on the real host before release.

### Task 13: Rule tests — BLOCKED until the user names a source

**Files:** Create `tests/rules/README.md`, `tests/rules/test_rules.py`

Covers Ashtakoota, Manglik, daytime windows, Ashtakavarga totals (SAV 337), combustion and aspects, each against the named source, and a review of the Vashya shortcut in `compatibility.py`.

- [ ] **Step 1 (can run now):** test that the sarvashtakavarga of every baseline chart sums to 337.
- [ ] **Step 2 (needs the source):** copy each table from the source into `tests/rules/`, citing page or table number, and write one test per table. Report every difference with both values; do not change the engine to match without the user's decision.

---

## Stage 0B exit

All tests pass, the rule tests pass against the named source, the load test passes, and the coverage report has been seen and accepted by the user.

## Not in this stage

The mobile app, hosting and deployment, uptime monitoring and alerts (they need the host), the web app, the MCP servers, and attestation (D22).
