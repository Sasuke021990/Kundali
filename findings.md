# Findings — Jyotish Kundali Project

> Facts discovered about the codebase and stack. Update after ANY discovery.

## Repository facts

- Deterministic Jyotish computation repo (Python). No LLM/AI SDK wired (verified 2026-11-02).
- Core modules: `kundli.py` (chart, timing, forecast), `compatibility.py`, `ashtakavarga.py`,
  `navamsha.py`, `panchanga.py`, `saturn_cycles.py`.
- `jyotish_api/main.py` — 8 FastAPI apps mounted on ONE process (`uvicorn jyotish_api.main:app --port 8741`),
  prefixes: /kundli /timing /forecast /compatibility /ashtakavarga /saturn-cycles /panchanga /navamsha.
- Every API has `/docs`, `/redoc`, `/openapi.json`, and `/health`; root has `/connections` and `/`.
- CORS currently allows all origins (`allow_origins=["*"]`) — public site needs restriction (v1 item).
- MCP servers 8742–8749 wrap the same functions; NOT needed by the web app (HTTP API used).
- `mcp_servers/runtime.py:13` — pattern to follow for launching sidecar processes (serve() + add_health()).
- `data/saturn_sign_passages.json` — precomputed table; Kundli/timing responses already include ashtakavarga + navamsha (README:116,116; FUNCTIONS.md).

## API contracts (from main.py)

- BirthBody: `dob YYYY-MM-DD`, `tob HH:MM`, `location` (Nominatim geocode, HTTP 400 on failure with detail).
- TimingBody/ForecastBody/AshtakavargaBody/NavamshaBody/SaturnCycleBody accept `natal_chart` dict OR `dob/tob/location`.
- CompatibilityBody accepts `male_chart`+`female_chart` OR paired `male_*`/`female_*` birth fields.
- PanchangaBody: `date` + place as `location` OR `lat/lon/elevation_m/timezone_name` OR natal/birth fallback; `at_time` optional.
- Forecast: `start_date`, `days` 1–3660, `time` default 09:00.
- SaturnCycle: `as_of_date` + optional `as_of_time`.
- Kundli response keys: `metadata`, `lagna`, `planets`, `houses`, `ashtakavarga`, `navamsha_d9` (README:282).

## AI summarizer facts (research)

- SmolLM2-360M-Instruct Q4_K_M GGUF ≈ 250 MB on disk; runs well on CPU via llama.cpp.
- `llama-cpp-python` can load GGUF from a local path; configurable threads/n_ctx/gpu_layers — matches the .env-override requirement.
- Model must be downloaded explicitly (build step / setup script), not on first request (per A3).

## Platform notes

- OS: Windows (win32). Host is CPU-only currently. Docker available per repo Dockerfile.
- Existing Dockerfile runs API 8741 + MCP 8742–8749; web app must integrate cleanly (see design phase).
