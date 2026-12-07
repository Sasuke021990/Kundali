# Stage 0A: Engine Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Swiss Ephemeris (`pyswisseph`, AGPL) with Skyfield and JPL `de440s` so the backend can stay private, with results proven against the old engine and Jagannatha Hora.

**Architecture:** Record the old engine's outputs first. Then build one module, `ephemeris.py`, that owns all astronomy, and switch `kundli.py`, `panchanga.py` and `saturn_cycles.py` to it one at a time. No other module imports an ephemeris library.

**Tech Stack:** Python 3.12, Skyfield, jplephem (installed by Skyfield), numpy, pytest, Docker (only to run the old engine once).

**Spec:** `docs/mobile-app-design.md` (sections 5, 8, 9; decisions D19, D20, D21)

## Global Constraints

- After this stage `pyswisseph` is in no requirements file, no production module and no production image.
- Do not copy code from Swiss Ephemeris or `libephemeris`. Write formulas from the published sources named in the tasks.
- Ephemeris file: `data/de440s.bsp`. It is not committed, it ships in the production image, and the running app never downloads it.
- Downloading it (about 32 MB from `ssd.jpl.nasa.gov`) and installing packages need the user's permission before the first run.
- Supported astronomy range: 1850-01-01 to 2149-12-31 UTC. Outside it, raise `ValueError` containing `supported ephemeris range`.
- Instants are treated as UT, as the current `julday` path does.
- Lahiri ayanamsa, mean lunar node (not true node), whole-sign houses.
- Sunrise and sunset: apparent upper limb, refraction estimated from observer elevation, no horizon dip.
- Panchanga limbs are geocentric; sunrise and sunset are topocentric (D20).
- Tolerances: longitudes, ascendant, ayanamsa and Rahu/Ketu within 0.01 degrees; sunrise and sunset within 60 seconds; dasha dates within one day.
- Public function names and JSON output keys do not change.
- Tests never use the network.
- Confirm every Skyfield name used here against the installed version before relying on it.
- Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Commands are PowerShell, run from the repository root.
- Docker Desktop must be running. Python code and tests run in Linux containers, as in production; nothing is installed on Windows.

**Test command** (used by every task; add test file paths at the end). `--network none` enforces "no network":

```powershell
docker run --rm --network none -v "${PWD}:/app" jyotish-dev python -m pytest -v
```

## Review Focus

1. A birth above the Arctic Circle: the lagna matches the old engine, not the opposite point (Task 4).
2. A date or forecast window that leaves the ephemeris range: a clear `ValueError`, never a raw Skyfield error that becomes HTTP 500 (Tasks 2 and 6).
3. `data/de440s.bsp` missing: the error names the fetch script and nothing is downloaded (Task 2).
4. Simultaneous requests for different places: same answers as one at a time (Task 7).
5. A body within 0.01 degrees of a sign or pada edge, or a planet nearly stationary: the only places where sign or retrograde may differ from the old engine (Tasks 3 and 6).

## File Structure

| File | Responsibility |
|---|---|
| `ephemeris.py` (new) | Time conversion, ayanamsa, positions, ascendant, sunrise and sunset |
| `scripts/fetch_ephemeris.py` (new) | Download and verify `data/de440s.bsp` |
| `tests/baseline/capture_baseline.py` (new) | Record old-engine outputs. Deleted from use after Task 1; kept for the record |
| `tests/baseline/engine_baseline.json`, `saturn_swiss.json` (new) | Recorded outputs |
| `tests/conftest.py`, `pytest.ini`, `tests/Dockerfile.dev` (new) | Test setup |
| `tests/test_ephemeris.py`, `test_kundli.py`, `test_panchanga.py`, `test_saturn.py`, `test_licensing.py`, `test_reference.py` (new) | Tests |
| `kundli.py`, `panchanga.py`, `saturn_cycles.py` | Use `ephemeris` |
| `requirements.txt`, `Dockerfile`, `.gitignore`, `README.md`, `FUNCTIONS.md`, `jyotish_api/main.py`, `data/saturn_sign_passages.json` | Follow-through |

---

### Task 1: Record the old engine

**Files:**
- Create: `tests/baseline/capture_baseline.py`, `tests/baseline/engine_baseline.json`, `tests/baseline/saturn_swiss.json`, `tests/conftest.py`, `tests/test_baseline.py`, `pytest.ini`, `tests/Dockerfile.dev`

**Interfaces:**
- Produces: fixture `baseline: dict` (the JSON); helper `angle_diff(a: float, b: float) -> float` (shortest arc, degrees); helper `near_edge(degree: float, span: float, tol: float = 0.01) -> bool`; fixture `offline_geocoder` (patches `kundli._geocode_location` to return `LocationDetails(query, query, latitude, longitude, country)` from the baseline case whose `id` equals the query).
- `engine_baseline.json` keys:
  - `raw`: `[{jd, ayanamsa, bodies: {name: [longitude, speed]}, ascendants: [{latitude, longitude, value}]}]`
  - `sun_events`: `[{latitude, longitude, elevation_m, after_utc, rise_utc|null, set_utc|null}]`
  - `charts`: `[{id, dob, tob, latitude, longitude, elevation_m, timezone, country, chart, timing}]`
  - `panchanga`: `[{id, date, result|null, error|null, geocentric_sunrise|null}]`, where `geocentric_sunrise` is `{tithi, nakshatra, yoga, karana}` as 1-based indices

Chart cases (id, date, time, latitude, longitude, elevation m, zone):

| id | birth | place |
|---|---|---|
| gadag | 1990-04-02 06:30 | 15.4298, 75.6297, 654, Asia/Kolkata |
| hubli | 1998-04-10 17:25 | 15.3647, 75.1240, 671, Asia/Kolkata |
| bengaluru | 1990-01-15 14:30 | 12.9716, 77.5946, 920, Asia/Kolkata |
| mumbai1900 | 1900-01-02 12:00 | 19.0760, 72.8777, 14, Asia/Kolkata |
| london | 1975-06-21 04:10 | 51.5074, -0.1278, 11, Europe/London |
| newyork | 1955-11-03 23:45 | 40.7128, -74.0060, 10, America/New_York |
| sydney | 2005-12-31 00:05 | -33.8688, 151.2093, 58, Australia/Sydney |
| quito | 2024-02-29 18:00 | -0.1807, -78.4678, 2850, America/Guayaquil |
| tromso | 1988-03-20 09:00 | 69.6492, 18.9553, 10, Europe/Oslo |
| longyearbyen | 1995-10-05 12:00 | 78.2232, 15.6267, 10, Arctic/Longyearbyen |

Grids:
- `raw.jd`: 2415020.5 (1900-01-01) stepping 1131.37 days while below 2506000, plus 2451545.0 and 2435553.5. Ascendants at latitudes 0, 13.0, 51.5, 69.65, 78.22, -33.9, each at longitude 75.6.
- `sun_events`: every case place, `after_utc` 00:00 on the 5th of each month of 2026.
- `timing`: `get_timing_telemetry(chart, "2026-12-07", "09:00")`.
- `panchanga`: every case place on dates 2026-10-15 and 2026-12-07.

- [ ] **Step 1: Write `capture_baseline.py`**

It adds the repository root to `sys.path`, patches the geocoder from the case table, and uses the current functions (`get_kundli_json`, `get_timing_telemetry`, `get_daily_panchanga` with explicit coordinates, `panchanga._sun_event`). Raw values call `swe` exactly as `kundli._calculate_body` and `_calculate_ascendant` do. `geocentric_sunrise` computes Sun and Moon without `FLG_TOPOCTR` at the recorded sunrise. Errors are recorded as strings, not raised.

- [ ] **Step 2: Run it inside the current image**

```powershell
docker build -t jyotish-baseline .
```

```powershell
docker run --rm -v "${PWD}\tests:/app/tests" jyotish-baseline python tests/baseline/capture_baseline.py
```

Expected: `tests/baseline/engine_baseline.json` exists.

- [ ] **Step 3: Keep the old Saturn table**

```powershell
Copy-Item data\saturn_sign_passages.json tests\baseline\saturn_swiss.json
```

- [ ] **Step 4: Add test setup**

`pytest.ini`: `pythonpath = .`, `testpaths = tests`. `tests/Dockerfile.dev`: `FROM jyotish-baseline`, then `pip install --no-cache-dir pytest "skyfield>=1.55" tzdata`. Then `conftest.py` with the interfaces above, and:

```python
def test_baseline_is_complete(baseline):
    assert len(baseline["charts"]) == 10
    assert len(baseline["raw"]) > 75
    assert all("chart" in c and "timing" in c for c in baseline["charts"])
    gadag = next(c for c in baseline["charts"] if c["id"] == "gadag")
    assert gadag["chart"]["planets"]["Mars"]["sign"] == "Capricorn"
```

- [ ] **Step 5: Build the test image and run**

```powershell
docker build -t jyotish-dev -f tests/Dockerfile.dev .
```

Run the test command with `tests/test_baseline.py`. Expected: PASS

- [ ] **Step 6: Commit** `test: record Swiss Ephemeris baseline before migration`

---

### Task 2: Ephemeris file, time and ayanamsa

**Files:**
- Create: `scripts/fetch_ephemeris.py`, `ephemeris.py`, `tests/test_ephemeris.py`
- Modify: `requirements.txt` (add `skyfield>=1.55`, `tzdata`; keep `pyswisseph` until Task 9), `.gitignore` (add `data/de440s.bsp`)

**Interfaces:**
- Produces, all in `ephemeris.py`:
  - `EPHEMERIS_PATH: Path` = `data/de440s.bsp`
  - `class EphemerisError(ValueError)`
  - `julian_day(moment: datetime) -> float` (aware datetime; naive raises `EphemerisError`)
  - `datetime_from_julian_day(jd_ut: float) -> datetime` (UTC)
  - `lahiri_ayanamsa(jd_ut: float) -> float`
  - `_check_range(jd_ut: float) -> None`, `_load()` (cached timescale and kernel)

- [ ] **Step 1: Write the failing tests**

```python
def test_julian_day_j2000():
    assert julian_day(datetime(2000, 1, 1, 12, tzinfo=timezone.utc)) == pytest.approx(2451545.0, abs=1e-9)

def test_julian_day_round_trip():
    moment = datetime(1900, 1, 2, 6, 38, 30, tzinfo=timezone.utc)
    assert abs((datetime_from_julian_day(julian_day(moment)) - moment).total_seconds()) < 0.001

def test_ayanamsa_matches_baseline(baseline):
    for row in baseline["raw"]:
        assert angle_diff(lahiri_ayanamsa(row["jd"]), row["ayanamsa"]) <= 0.01

def test_ayanamsa_matches_published_1956_value():
    assert lahiri_ayanamsa(2435553.5) == pytest.approx(23.2502, abs=0.006)

@pytest.mark.parametrize("jd", [2396758.0, 2506400.0])  # 1849, 2150
def test_out_of_range_is_a_value_error(jd):
    with pytest.raises(ValueError, match="supported ephemeris range"):
        lahiri_ayanamsa(jd)

def test_missing_kernel_names_the_fetch_script(monkeypatch, tmp_path):
    monkeypatch.setattr(ephemeris, "EPHEMERIS_PATH", tmp_path / "absent.bsp")
    ephemeris._load.cache_clear()
    with pytest.raises(ValueError, match="scripts/fetch_ephemeris.py"):
        ephemeris._load()
    ephemeris._load.cache_clear()
```

- [ ] **Step 2: Run the test command with `tests/test_ephemeris.py` and see it fail** (`ModuleNotFoundError: ephemeris`)

- [ ] **Step 3: Write `scripts/fetch_ephemeris.py`**

Source `https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp`, standard library only, download to a temporary file, verify SHA-256 against `EXPECTED_SHA256`, then rename. Skip if the file exists and matches; exit non-zero on mismatch. On the first run, record the observed hash in `EXPECTED_SHA256`. Ask the user before running it.

```powershell
docker run --rm -v "${PWD}:/app" jyotish-dev python scripts/fetch_ephemeris.py
```

- [ ] **Step 4: Implement the interfaces**

Julian day is plain arithmetic from J2000 (`2451545.0` at 2000-01-01 12:00 UTC); Skyfield time is `ts.ut1_jd(jd_ut)`, with `load.timescale()` using its built-in Delta T. Ayanamsa:

```python
T = (t.tt - 2451545.0) / 36525.0
precession_arcsec = 5028.796195 * T + 1.1054348 * T**2 + 0.00007964 * T**3  # IAU 2006 p_A
ayanamsa = AYANAMSA_J2000 + precession_arcsec / 3600.0
```

`_check_range` accepts `2396758.5 <= jd_ut <= 2506331.5` (1850-01-01 to 2150-01-01) and applies to the requested instant only, so speed sampling just past an edge still works. `AYANAMSA_J2000` is the baseline row at `jd == 2451545.0` (expected between 23.85 and 23.86), written as a constant with a comment saying it fixes the Lahiri zero point.

- [ ] **Step 5: Run and see them pass**

- [ ] **Step 6: Commit** `feat: add ephemeris module with time and Lahiri ayanamsa`

---

### Task 3: Planet and node positions

**Files:**
- Modify: `ephemeris.py`, `tests/test_ephemeris.py`

**Interfaces:**
- Produces: `BODIES = ("Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu")`; `sidereal_position(jd_ut: float, body: str) -> tuple[float, float]` returning longitude in `[0, 360)` and speed in degrees per day. Unknown body raises `EphemerisError`.

- [ ] **Step 1: Write the failing tests**

```python
@pytest.mark.parametrize("body", BODIES)
def test_positions_match_baseline(baseline, body):
    for row in baseline["raw"]:
        longitude, speed = sidereal_position(row["jd"], body)
        old_longitude, old_speed = row["bodies"][body]
        assert angle_diff(longitude, old_longitude) <= 0.01, row["jd"]
        if abs(old_speed) > 0.001:
            assert (speed < 0) == (old_speed < 0), row["jd"]

def test_unknown_body():
    with pytest.raises(ValueError):
        sidereal_position(2451545.0, "Pluto")
```

- [ ] **Step 2: Run and see them fail**

- [ ] **Step 3: Implement**

Planets: apparent geocentric position, `earth.at(t).observe(target).apparent()`, longitude in `skyfield.framelib.ecliptic_frame`. Targets: `sun`, `moon`, `mercury`, `venus`, `mars barycenter`, `jupiter barycenter`, `saturn barycenter`.

```python
sidereal = (true_ecliptic_longitude - nutation_in_longitude - lahiri_ayanamsa(jd_ut)) % 360.0
```

Rahu (Meeus, Astronomical Algorithms, chapter 47; `T` in TT centuries from J2000; no nutation term):

```python
node = 125.0445479 - 1934.1362891*T + 0.0020754*T**2 + T**3/467441.0 - T**4/60616000.0
sidereal = (node - lahiri_ayanamsa(jd_ut)) % 360.0
```

Speed: central difference over `jd_ut ± 0.01`, wrapped to the shortest arc.

- [ ] **Step 4: Run and see them pass.** If one body is consistently off, fix the reduction. Do not widen the tolerance; if 0.01 degrees cannot be met, stop and report.

- [ ] **Step 5: Commit** `feat: sidereal planet and mean node positions from de440s`

---

### Task 4: Ascendant

**Files:**
- Modify: `ephemeris.py`, `tests/test_ephemeris.py`

**Interfaces:**
- Produces: `sidereal_ascendant(jd_ut: float, latitude: float, longitude: float) -> float`

- [ ] **Step 1: Write the failing test** (includes the polar rows)

```python
def test_ascendant_matches_baseline(baseline):
    for row in baseline["raw"]:
        for item in row["ascendants"]:
            value = sidereal_ascendant(row["jd"], item["latitude"], item["longitude"])
            assert angle_diff(value, item["value"]) <= 0.01, (row["jd"], item["latitude"])
```

- [ ] **Step 2: Run and see it fail**

- [ ] **Step 3: Implement**

`ramc` is Greenwich apparent sidereal time (`t.gast`, hours) × 15 plus east longitude; `eps` is true obliquity (mean plus nutation in obliquity).

```python
asc = atan2(cos(ramc), -(sin(ramc)*cos(eps) + tan(latitude)*sin(eps)))
sidereal = (degrees(asc) - nutation_in_longitude - lahiri_ayanamsa(jd_ut)) % 360.0
```

Inside the polar circle (`abs(latitude) >= 90 - eps`), keep the ascendant ahead of the midheaven, before the sidereal reduction:

```python
mc = atan2(sin(ramc), cos(ramc)*cos(eps))
if (degrees(asc) - degrees(mc) + 180.0) % 360.0 - 180.0 < 0.0:
    asc += pi
```

- [ ] **Step 4: Run and see it pass**

- [ ] **Step 5: Commit** `feat: sidereal ascendant`

---

### Task 5: Sunrise and sunset

**Files:**
- Modify: `ephemeris.py`, `tests/test_ephemeris.py`

**Interfaces:**
- Produces: `sun_event(after: datetime, kind: str, latitude: float, longitude: float, elevation_m: float) -> datetime`, `kind` is `"rise"` or `"set"`, result is the first such event in the 48 hours after `after`, in UTC. None found raises `EphemerisError`.

- [ ] **Step 1: Write the failing tests**

```python
def test_sun_events_match_baseline(baseline):
    for row in baseline["sun_events"]:
        after = datetime.fromisoformat(row["after_utc"])
        for kind, key in (("rise", "rise_utc"), ("set", "set_utc")):
            old = row[key] and datetime.fromisoformat(row[key])
            if old is None or old - after > timedelta(hours=48):
                with pytest.raises(ValueError):
                    sun_event(after, kind, row["latitude"], row["longitude"], row["elevation_m"])
            else:
                new = sun_event(after, kind, row["latitude"], row["longitude"], row["elevation_m"])
                assert abs((new - old).total_seconds()) <= 60, (row, kind)
```

Rows above 66 degrees latitude may differ by more than 60 seconds where the Sun grazes the horizon; list any such row in the test with its reason rather than raising the tolerance.

- [ ] **Step 2: Run and see it fail**

- [ ] **Step 3: Implement**

Observer `earth + wgs84.latlon(latitude, longitude, elevation_m=elevation_m)`; `skyfield.almanac.find_risings` / `find_settings` with an explicit `horizon_degrees`, keeping only entries flagged as real crossings.

```python
pressure = 1013.25 * (1.0 - 0.0065 * elevation_m / 288.0) ** 5.255
refraction = 0.5667 * pressure / 1013.25          # degrees at the horizon
semidiameter = 0.26656 / sun_distance_au          # degrees
horizon_degrees = -(refraction + semidiameter)
```

If a consistent offset remains, adjust only the `0.5667` constant and record why.

- [ ] **Step 4: Run and see it pass**

- [ ] **Step 5: Commit** `feat: topocentric sunrise and sunset`

---

### Task 6: Switch the chart, timing and forecast

**Files:**
- Modify: `kundli.py` (imports; `SIDEREAL_CONSISTENCY_DEGREES` line 66; `GRAHA_BODIES` lines 89-104; comment near line 250; Julian day lines 522-565; lines 582-595 and 637-792; `compute_chart` lines 830-854; `get_timing_telemetry` lines 2280-2305; module docstring)
- Test: `tests/test_kundli.py`

**Interfaces:**
- Consumes: `julian_day`, `lahiri_ayanamsa`, `sidereal_position`, `sidereal_ascendant`
- Produces: `GRAHA_BODIES: tuple[tuple[str, str], ...]` (name, abbreviation). `_calculate_body`, `_calculate_ascendant`, `_calculate_ayanamsa`, `_parse_calc_ut`, `_ephemeris_flags`, `_configure_lahiri` and `_gregorian_julian_day` are removed.

- [ ] **Step 1: Write the failing tests**

```python
@pytest.mark.parametrize("case_id", ["gadag","hubli","bengaluru","mumbai1900","london",
                                     "newyork","sydney","quito","tromso","longyearbyen"])
def test_chart_matches_baseline(baseline, offline_geocoder, case_id):
    case = next(c for c in baseline["charts"] if c["id"] == case_id)
    new, old = get_kundli_json(case["dob"], case["tob"], case_id), case["chart"]
    assert angle_diff(new["metadata"]["ayanamsa"]["value_deg"],
                      old["metadata"]["ayanamsa"]["value_deg"]) <= 0.01
    assert new["lagna"]["sign_number"] == old["lagna"]["sign_number"] or near_edge(old["lagna"]["degree_in_sign"], 30)
    for name, planet in old["planets"].items():
        got = new["planets"][name]
        assert angle_diff(got["total_degree"], planet["total_degree"]) <= 0.01, name
        if not near_edge(planet["total_degree"], 360 / 108):
            for key in ("sign_number", "nakshatra", "pada", "house"):
                assert got[key] == planet[key], (name, key)

def test_timing_matches_baseline(baseline):
    for case in baseline["charts"]:
        new = get_timing_telemetry(case["chart"], "2026-12-07", "09:00")
        old = case["timing"]
        assert new["active_dasha"] == old["active_dasha"], case["id"]
        for name, record in old["transits"].items():
            assert new["transits"][name]["sign_number"] == record["sign_number"] or near_edge(record["degree_in_sign"], 30)
            assert abs(new["transits"][name]["degree_in_sign"] - record["degree_in_sign"]) <= 0.02

def test_forecast_past_the_range_is_a_value_error(baseline):
    chart = baseline["charts"][0]["chart"]
    with pytest.raises(ValueError, match="supported ephemeris range|Saturn table"):
        generate_forecast_window(chart, "2149-12-20", days=30)
```

The timing and forecast tests need Tasks 7 and 8 to be fully independent of `swisseph`; they run against the old Panchanga and Saturn code until then, so mark none of them skipped.

- [ ] **Step 2: Run.** Expected: tests fail only where values or behaviour differ; before the edit they fail on the missing `supported ephemeris range` message.

- [ ] **Step 3: Switch `kundli.py` to `ephemeris`.** Ketu stays Rahu + 180. Rahu and Ketu stay marked retrograde.

- [ ] **Step 4: Run the test command with `tests/test_kundli.py` and see it pass**

- [ ] **Step 5: Check the PNG still renders**

```powershell
docker run --rm -v "${PWD}:/app" jyotish-dev python kundli.py --output_file kundli_check.png
```

Expected: `Successfully generated Kundli:` (this one uses the live geocoder, so ask first or skip and say so).

- [ ] **Step 6: Commit** `refactor: chart and timing use the ephemeris module`

---

### Task 7: Switch Panchanga, geocentric limbs

**Files:**
- Modify: `panchanga.py` (imports; `_jd`, `_from_jd` lines 103-113; `_sun_event`, `_sidereal_pair` lines 151-201; `_limbs` line 270; `_rise_on` line 359; calls at lines 431-446, 458, 485; docstring)
- Test: `tests/test_panchanga.py`

**Interfaces:**
- Consumes: `julian_day`, `sidereal_position`, `sun_event`
- Produces: `_limbs(moment: datetime) -> dict[str, object]` (no observer arguments). `_jd`, `_from_jd`, `_sun_event`, `_sidereal_pair` are removed.

- [ ] **Step 1: Write the failing tests**

```python
def _run(case, date):
    return get_daily_panchanga(date, latitude=case["latitude"], longitude=case["longitude"],
                               elevation_m=case["elevation_m"], timezone_name=case["timezone"])

def test_panchanga_matches_baseline(baseline):
    cases = {c["id"]: c for c in baseline["charts"]}
    for row in baseline["panchanga"]:
        case = cases[row["id"]]
        if row["error"]:
            with pytest.raises(ValueError, match="No topocentric sunrise"):
                _run(case, row["date"])
            continue
        new = _run(case, row["date"])["daily_panchanga"]
        old = row["result"]["daily_panchanga"]
        for key in ("sunrise", "sunset", "sunrise_next"):
            delta = datetime.fromisoformat(new["solar_day"][key]) - datetime.fromisoformat(old["solar_day"][key])
            assert abs(delta.total_seconds()) <= 60, (row["id"], key)
        for limb, index in row["geocentric_sunrise"].items():
            assert new["attributes"][limb]["index"] == index, (row["id"], row["date"], limb)

def test_concurrent_requests_match_serial(baseline):
    cases = [c for c in baseline["charts"] if c["id"] in ("gadag","london","newyork","sydney")] * 8
    serial = [_run(c, "2026-10-15") for c in cases]
    with ThreadPoolExecutor(max_workers=8) as pool:
        assert list(pool.map(lambda c: _run(c, "2026-10-15"), cases)) == serial
```

A limb that changes within one minute of sunrise may differ; list any such row with its reason.

- [ ] **Step 2: Run and see them fail**

- [ ] **Step 3: Switch `panchanga.py`.** `_rise_on` catches `EphemerisError` and raises its existing `No topocentric sunrise on <date>` message.

- [ ] **Step 4: Run and see them pass**

- [ ] **Step 5: Commit** `refactor: Panchanga uses the ephemeris module with geocentric limbs`

---

### Task 8: Rebuild the Saturn table

**Files:**
- Modify: `saturn_cycles.py` (import line 17; `_TABLE_END` line 21; `_saturn_sign`, `_jd` lines 64-75; payload `"ephemeris"` line 125; `_utc_iso` lines 135-139; docstring), `data/saturn_sign_passages.json`
- Test: `tests/test_saturn.py`

**Interfaces:**
- Consumes: `julian_day`, `datetime_from_julian_day`, `sidereal_position`
- Produces: `_TABLE_END = datetime(2150, 1, 1, tzinfo=timezone.utc)`, table `"ephemeris": "JPL DE440s"`

- [ ] **Step 1: Write the failing tests**

```python
def test_table_header():
    table = json.loads(Path("data/saturn_sign_passages.json").read_text("utf-8"))
    assert table["ephemeris"] == "JPL DE440s"
    assert table["end_utc"].startswith("2150-01-01")

def test_ingresses_match_old_table():
    old = json.loads(Path("tests/baseline/saturn_swiss.json").read_text("utf-8"))["passages"]
    new = json.loads(Path("data/saturn_sign_passages.json").read_text("utf-8"))["passages"]
    old = [p for p in old if p["start_utc"] < "2149"]
    for previous, current in zip(old, new):
        assert previous["sign_number"] == current["sign_number"]
        delta = datetime.fromisoformat(current["start_utc"]) - datetime.fromisoformat(previous["start_utc"])
        assert abs(delta.total_seconds()) <= 86400, previous["start_utc"]
```

If Saturn stations close to a sign edge, one table may hold a very short extra passage; handle that pair explicitly in the test with its dates.

- [ ] **Step 2: Run and see them fail**

- [ ] **Step 3: Switch the module, then rebuild**

```powershell
docker run --rm --network none -v "${PWD}:/app" jyotish-dev python -m saturn_cycles
```

- [ ] **Step 4: Run the whole test command and see it pass**

- [ ] **Step 5: Commit** `refactor: rebuild Saturn table from de440s, 1880 to 2149`

---

### Task 9: Remove Swiss Ephemeris

**Files:**
- Modify: `requirements.txt`, `Dockerfile`, `README.md` (lines 9, 13, 128, 141), `FUNCTIONS.md` (lines 204, 372), `jyotish_api/main.py` (line 279)
- Create: `tests/test_licensing.py`, `THIRD_PARTY_NOTICES.md`

**Interfaces:**
- Consumes: everything above. Produces nothing new.

- [ ] **Step 1: Write the failing test**

```python
ROOT = Path(__file__).resolve().parents[1]

def test_no_swiss_ephemeris_in_shipped_code():
    files = [*ROOT.glob("*.py"), *ROOT.glob("jyotish_api/*.py"), *ROOT.glob("mcp_servers/*.py"),
             ROOT / "requirements.txt", ROOT / "Dockerfile"]
    offenders = [f.name for f in files
                 if re.search(r"swiss.?eph|libephemeris", f.read_text("utf-8"), re.I)]
    assert offenders == []

def test_dockerfile_ships_the_ephemeris():
    text = (ROOT / "Dockerfile").read_text("utf-8")
    assert "ephemeris.py" in text and "fetch_ephemeris.py" in text
```

- [ ] **Step 2: Run and see it fail**

- [ ] **Step 3: Update the files**

`Dockerfile`: copy `ephemeris.py` and `scripts/`, run `python scripts/fetch_ephemeris.py` at build time after `COPY data ./data`, and drop the `gcc g++` install if the image builds without it. Documents say Skyfield with JPL DE440s, geocentric Panchanga limbs and a 1880 to 2149 Saturn table. `THIRD_PARTY_NOTICES.md` carries the MIT notices for Skyfield and jplephem, the NAIF acknowledgement, and the ODbL line for timezonefinder boundary data.

- [ ] **Step 4: Build the production image and rebuild the test image from it**

Change `tests/Dockerfile.dev` to `FROM jyotish-telemetry` with `pip install --no-cache-dir pytest`.

```powershell
docker build -t jyotish-telemetry .
```

```powershell
docker build -t jyotish-dev -f tests/Dockerfile.dev .
```

```powershell
docker run --rm --network none jyotish-telemetry python -c "import importlib.util, ephemeris; assert importlib.util.find_spec('swisseph') is None; print(ephemeris.sidereal_position(2451545.0, 'Sun'))"
```

Then run the whole test command. Expected: all tests pass without `swisseph` installed; the check prints a longitude with networking disabled.

- [ ] **Step 5: Commit** `chore: remove Swiss Ephemeris and add third party notices`

---

### Task 10: Check against Jagannatha Hora

**Files:**
- Create: `tests/reference/jhora.template.json`, `tests/reference/README.md`, `tests/test_reference.py`
- Needs from the user: `tests/reference/jhora.json`

**Interfaces:**
- Template: `{"settings": {"ayanamsa": null, "node": "mean", "sunrise": null, "dasha_year": null}, "cases": [{"id", "ayanamsa", "longitudes": {"Lagna","Sun","Moon","Mars","Mercury","Jupiter","Venus","Saturn","Rahu","Ketu"}, "sunrise", "sunset", "first_mahadasha_end", "next_mahadasha_lord"}]}`. Cases: `gadag`, `hubli`, `london`, `newyork`. Longitudes are decimal degrees 0 to 360; sunrise and sunset are `HH:MM:SS` local on the birth date.

- [ ] **Step 1: Write the template and `tests/reference/README.md`**, saying where each value comes from in Jagannatha Hora and to record the settings used.

- [ ] **Step 2: Write `test_reference.py`**

For each case: longitudes and ayanamsa within 0.01 degrees of `get_kundli_json` (Lagna from `sign_number` and `degree_in_sign`); sunrise and sunset within 60 seconds of `sun_event`; mahadasha one day before `first_mahadasha_end` differs from `next_mahadasha_lord` and one day after equals it, using `get_timing_telemetry`. The module is skipped with the message `tests/reference/jhora.json not provided` when the file is absent.

- [ ] **Step 3: Ask the user to fill `jhora.json`**, then run the test command with `tests/test_reference.py -rs`.

Expected: PASS with **no skips**. A mismatch is reported to the user with both values; do not change tolerances to hide it.

- [ ] **Step 4: Commit** `test: verify engine against Jagannatha Hora`

---

## Stage 0A exit

- `pytest -rs` passes with no skipped reference tests.
- The image builds and computes with networking disabled.
- Any documented exception (polar sunrise, edge-of-sign, short Saturn passage) is listed in a test with its reason and shown to the user.
