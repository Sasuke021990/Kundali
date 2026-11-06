# Task Plan — Jyotish Kundli Web App

> Working memory on disk. Re-read before decisions. Update after each phase.

**Goal (v1):** Public end-user Kundli site — Vanilla JS + FastAPI static + all 8 APIs + configurable tiny GGUF summarizer (SmolLM2-360M-Instruct default, ~250MB Q4_K_M, CPU).

**Requirements doc:** `requirements.md` (confirmed). Contradictions resolve in favor of requirements.md.

## Phases

### Phase 1 — Design ( Alberto brainstorming handoff artifacts) — `complete`
- [x] Explore 2–3 design approaches (frontend/serve topology, AI runtime placement)
- [x] Decision log written (approach chosen + alternatives considered)
- [x] Architecture sections presented to user incrementally (Parts 1–4 all confirmed "good")

### Phase 2 — Project scaffold — `complete`
- [x] `jyotish_api/web/` created: index.html, css/theme.css + css/sections.css, js/ modules (main, state, api, ai, util, form/birth, 8 section stubs)
- [x] FastAPI static mount `/app` (html=True) + root `/` redirect → `/app/index.html`; old API index relocated to `/apis`
- [x] requirements.txt additions: httpx, python-dotenv, llama-cpp-python pin (CPU-wheel install note for Windows)
- [x] `.env.example` written (full schema; GGUF_MODEL_PATH blank; manual-download comments)
- [x] `ai_sidecar/` stubbed: `__init__.py`, config.py (env loader), model.py (LazyModel stub), prompts.py (SECTIONS + placeholder builder), server.py (/health, /status, /explain 503 placeholder, `_validate_boot_paths()` loud exit)
- [x] Dev env bootstrapped: uv venv on Python 3.11 (`.venv`), all deps installed; `jyotish_api.main` + `ai_sidecar.server` import ok; live smoke PASSED (/ 307, /app/* 200, /apis 200, /health ok, live POST /kundli/chart ok)

### Phase 3 — API client layer — `complete`
- [x] `js/api.js`: ENDPOINTS map for all 8 endpoints + `post()`/`postSection()` + `ApiError` (no retries, errors surface verbatim; 422 validation arrays stringified)
- [x] Shared birth-form component (`js/form/birth.js`): 3 inputs → POST /kundli/chart → chart into state, chip + error card; clears `jy_sec:*` caches after chart set
- [x] Session state (`js/state.js`): sessionStorage `jy_` prefix, pub/sub, birthKey/birth/chart; `clear()` fixed to `Object.keys(sessionStorage)`
- [x] Wire section RENDERERS in main.js to the 8 section modules (shared `makeDataSection` factory in sections/pending.js; kundli renders the cached chart; compat stays a Phase 4 note)
- [x] Verify end-to-end flow in browser: form → chart → each tab reads state/section data (see progress.md test table)

### Phase 4 — Section UIs — `complete`
- [x] Kundli chart view (wheel + graha cards + houses) — done, verified in browser
- [x] Timing view (dasha card + transits table + lunar trigger) — done, verified in browser
- [x] Forecast timeline view (critical windows highlighted) — done, verified in browser (30-day timeline, 4 critical windows, risk chips)
- [x] Compatibility view (score meter + two-person form) — done, verified in browser (31.5/36 EXCELLENT, guna breakdown, manglik, synastry)
- [x] Ashtakavarga view (bindus grid + BAV table) — done, verified in browser (SAV 12 cells, BAV 7×12, total 337)
- [x] Saturn cycles view (phase cards) — done, verified in browser (Sade Sati + Ashtama + Kantaka)
- [x] Panchanga view (sunrise day panel + inauspicious clocks) — done, verified in browser
- [x] Navamsha view (D9 table + badges) — done, verified in browser

### Phase 5 — AI summarizer backend — `complete`
- [x] `ai_sidecar/` package: `server.py` (uvicorn, port 8750, runtime.py pattern), `prompts.py` (pure functions), `model.py` (lazy GGUF load)
- [x] `.env` schema + loader (GGUF_MODEL_PATH, n_ctx, threads, gpu_layers, max_tokens, temperature, host, port, AI_RATE_LIMIT)
- [x] Boot-time validation of `GGUF_MODEL_PATH` — fail loudly if missing, no silent fallback
- [x] `POST /explain` (SSE streaming, body `{section, data, question}`), `GET /status`, `GET /health`
- [x] `/ai/*` same-origin proxy in the 8741 app; AI_RATE_LIMIT enforcement

### Phase 6 — AI summarizer frontend — `complete`
- [x] "Explain this section" buttons; SSE streaming render (js/explain.js, wired into all 8 sections)
- [x] Loading / error / disabled states (status re-check on click)

### Phase 7 — Ops — `complete`
- [x] README: manual model download instructions (HF URL, 270,590,880 bytes, `.env` example) — no download script
- [x] Dockerfile update + `.env.example` — v1: CPU-only image; GGUF volume-mounted, never COPYed
- [x] CORS tightening in main.py (`allow_origins=["*"]` → env allowlist on root and every mounted sub-app)
- [x] Smoke tests: unit (prompt builders), integration curl one path per API (`scripts/smoke_curl.sh`)

### Phase 8 — Validation & polish — `complete`
- [x] End-to-end manual tour: Kundli → Timing → Forecast → Compatibility → Ashtakavarga → Saturn cycles → Panchanga → Navamsha — all rendered with zero console/page errors
- [x] README documenting: run, configure model, `.env` example — added 503 sidecar-down and truncation notes
- [x] Verify all 8 sections respond + 1 summary streamed end-to-end (streamed Explain from Kundli, `Done.`, text in `#explain-area`)

### Phase 9 — UI/UX audit & alignment — `complete`
- [x] Audit all 8 sections against ui-review checklist (tokens, a11y, coherence, mobile, typography, spacing)
- [x] Fix SVG namespace bug in `util.js el()` — Kundli wheel rendered as inline text, not a chart
- [x] Fix wheel cell geometry — `CELL_FILLS` had duplicate/degenerate cells; labels and planet dots now anchored to true cell centroids with clamping (all 24 labels + 9 dots clear the 3px stroke)
- [x] Dedupe shared primitives into `util.js`: `badge()`, `kv()`, `glyph()` (U+FE0E forces text presentation, not emoji); removed 6 duplicate `SIGN_GLYPH` maps
- [x] Add missing CSS: `.score-meter`/`.score-bar`/`.score-fill`/`.mini-bar`/`.mini-fill` (compat score bar was invisible)
- [x] Replace dead selectors `.saturn-status[?]`/`.filter-potency[?]` with real `.is-active`/`.is-idle`/`.is-weak`/`.is-strong`
- [x] One `table.data` style for all 7 data tables inside `.table-wrap`; all hex moved to `theme.css` tokens
- [x] Type scale (`--fs-sm`/`--fs-xs`/`--fs-2xs` at 12px floor); ~90 inline font-size styles replaced with `sub`/`tiny`
- [x] A11y: `:focus-visible` on all controls, `aria-current="page"` on active tab, `aria-live="polite"` on explain status, `prefers-reduced-motion` guard
- [x] Coherence: status color = severity (normal state neutral grey, red only for rows needing attention), nested-radius law (`--radius-inner: 6px`), 44px touch targets
- [x] Layout: transit table spans full row (no longer overlaps Lunar card), Navamsha table single-column (was crushed to 348px), forecast critical windows no longer overlap Major transits, Grahas 3-column grid (1850px → 679px)
- [x] Verify: 8-section DOM audit clean (0 overlaps, 0 clipped children, 0 page overflow, 0 sub-24px targets, 0 console errors); Explain re-verified streaming after changes; `pytest` 30 passed; smoke 13 routes 200

### Phase 10 — Fix-all pass (dead code, elevation, a11y, narrow viewport) — `complete`
- [x] `elevation_m` passthrough for forecast: `ForecastBody` + `build_forecast` + `generate_forecast_window` + MCP tool now accept it (the 400 error told users to pass a field the endpoint did not accept)
- [x] Smoke hermetic: forecast + panchanga payloads pass `elevation_m:671`, so the suite no longer depends on the Open-Meteo elevation API (it was returning 503); header comment updated
- [x] Dead code removed: `sections/pending.js` deleted (Phase 3 stub, never imported), `isAvailable` removed from `ai.js` and its `explain.js` import
- [x] Stop button: `explain.js` now shows a Stop control while streaming, wired to `ai.js stop()`; abort keeps partial text and shows `Stopped.`
- [x] Keyboard a11y: Chrome does not mark the internal calendar/clock picker of `input[type=date|time]` as `:focus-visible` (host does not even match `:focus`) — added `:focus-within` outline rule; every Tab stop now outlines solid
- [x] Narrow viewport (375px, tested via a same-origin 375px iframe): ashtakavarga blew the page out to 737px (`.bav-table` `min-width:44rem` propagated through the grid item's automatic minimum) — fixed with `.ash-grid > article { min-width: 0 }`; all 8 sections clean at 375px (no page overflow, no overlaps, no sub-24px targets)
- [x] Lighthouse: accessibility 100, best-practices 100; SEO 75 → added `<meta name="description">`
- [x] Docs: README + FUNCTIONS.md document forecast `elevation_m` and the fail-loudly behavior
- [x] Verify: `pytest` 30 passed, smoke **13/13** (hermetic), 15 JS files syntax ok, py compile ok, desktop 8-section audit clean (0 console errors), Explain stream + Stop both verified

**Known gaps (not in v1 scope):** nothing committed yet (8 modified + 10 untracked files); `/app` static files send no `Cache-Control`, so edited CSS can be served from heuristic browser cache until revalidated — fine for v1, consider `no-cache` or versioned assets later.

## Status log

| Date | Event |
|------|-------|
| 2026-11-02 | Requirements confirmed; requirements.md created |
| 2026-11-02 | Phase 1 started (design approaches) |
| 2026-11-02 | **Decision: Option 2 — Sidecar AI process.** Web app + static served by the existing 8741 process; AI summarizer a separate uvicorn process (port 8750) following the mcp_servers/runtime.py pattern; frontend calls it via same-origin proxy. Alt 1 (single process) rejected: CPU contention crash risk; Alt 3 (3 containers) rejected: over-engineering v1. |

| 2026-11-02 | **Correction applied:** model download is MANUAL only. No download script, no auto-fetch. Operator downloads GGUF (HF URL in README), sets `GGUF_MODEL_PATH` in `.env`; sidecar fails loudly at boot if path missing. |
| 2026-11-02 | **Design Part 4 (errors + tests) confirmed by user: "good"** — tables above recorded in requirements.md as behavioral contract; testing = pytest (prompts/env/sse/limit/proxy) + curl smoke + manual E2E tour; no CI/browser automation in v1. |
| 2026-11-02 | **Phase 1 (design) COMPLETE. Phase 2 (scaffold) started.** |
| 2026-11-02 | **Phase 2 (scaffold) COMPLETE + smoke PASSED.** `/` → `/app/index.html` (307), `/app/*` 200, `/apis` 200, `/health` + `/timing/health` ok, live `POST /kundli/chart` computed a real chart (nothing broken by edits). |
| 2026-11-02 | **Env decision:** dev venv is uv-managed CPython 3.11.15 at `.venv` — pyswisseph has no Windows wheel for Py3.12 and no MSVC toolchain on this machine; llama-cpp-python build deferred to Phase 5 (use prebuilt CPU wheel index `--extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu`, or docker). |
| 2026-11-02 | **Phase 3 (API client layer) started** — api.js/birth form/session state already landed with scaffold; remaining: wire RENDERERS registry + browser-flow verification. Phase 3 → `in_progress`. |
| 2026-11-02 | **Design Part 3 (frontend) confirmed by user: "good"** — vanilla JS ES modules under `jyotish_api/web/`, one page with hash routing (#/kundli … #/saturn), shared birth-form component, Kundli chart computed first and reused by all tabs, sessionStorage-only (no localStorage), lazy fetch on tab visit with per-section cache, compatibility as the only two-form view, Explain buttons armed by /ai/status at boot. |
| 2026-11-02 | **Phase 3 (API client layer) COMPLETE, browser E2E PASSED.** Fixed 2 bugs found in the tour: (1) `state.js clear()` used non-existent `sessionStorage.keys()` → `Object.keys(sessionStorage)`; (2) `api.js post()` rendered FastAPI 422 `detail` arrays as "[object Object]" → validation errors now stringified as `body.dob: Field required …`. Kundli section renders the cached chart synchronously (BirthBody needs dob/tob/location, so `/kundli/chart` is not re-probed); all 7 data sections show real API JSON via `loadSection` (`natal_chart` + todayISO extras); compat shows the Phase 4 note; only console error is the expected pre-Phase-5 `/ai/status` 404. |
| 2026-11-02 | **Phase 4 COMPLETE.** All 8 section UIs built and browser-verified: Kundli (reference-image wheel), Timing, Forecast (30-day timeline + critical windows), Compatibility (two-birth form + score meter + guna/manglik/synastry), Ashtakavarga (SAV 12 + BAV 7×12), Saturn cycles (Sade Sati/Ashtama/Kantaka), Panchanga (attributes/solar/windows/instant), Navamsha (D9 lagna + graha table). Only console error is expected pre-Phase-5 `/ai/status` 404. Phase 4 marked complete. |
| 2026-11-02 | **Kundli UI done (v2):** North-Indian SVG wheel matching reference image — peach cells + orange grid, 12 houses numbered "1st House"…"12th House" anticlockwise from top, sign glyphs, graha dots, 9 graha cards, centre Lagna symbol. Verified: house 1 Virgo (Lagna), house 7 Pisces w/ Sun, 12 polygons + 9 cards, zero console errors. |
| 2026-11-02 | **Phases 5–6 COMPLETE.** `ai_sidecar/` implemented (lazy GGUF load, prompt builders, SSE `/explain`, `/status`, `/health`); `llama-cpp-python` 0.3.36 installed; SmolLM2-360M-Instruct Q4_K_M downloaded to `models/` (270,590,880 bytes verified). `/ai/*` proxy live with `AI_RATE_LIMIT=10/min`; Explain wired into all 8 sections and streamed end-to-end in the browser. |
| 2026-11-02 | **Tests:** `requirements-dev.txt` added; `pytest tests/test_prompts.py` → 30 passed. |
| 2026-11-02 | **Phase 7 (ops) COMPLETE.** CORS allowlist (`CORS_ALLOW_ORIGINS`) applied to root + all 8 mounts, `.env` loaded at import; Dockerfile uses CPU wheel index and copies `ai_sidecar`; Compose gained `api` + `ai` (port 8750, `./models:/models:ro`, healthchecks); `.dockerignore` excludes `models`/`.env`; `serve_all.py` starts the sidecar only when `GGUF_MODEL_PATH` is set. `scripts/smoke_curl.sh` passed 11 routes + `/ai/health` + `/ai/status`. |
| 2026-11-02 | **README:** added "Web app" and "AI summaries (optional)" sections; fixed stale root-index line (`/` → `/app/index.html`, API index at `/apis`); documented model download, `.env` knobs, both run commands, `/ai/*` proxy + rate limit, and Docker volume mount. `.gitignore` now excludes `.env` and `models/` (git check-ignore confirms). |
| 2026-11-02 | **Phase 8 started.** Remaining: manual tour of all 8 sections + one streamed summary; confirm no console errors and that `/ai/*` degrades cleanly when the sidecar is stopped. |
| 2026-11-02 | **Phase 8 COMPLETE.** Tour done on `1998-04-10 17:25 Hubli` (house 1 Virgo / house 7 Pisces; Timing Rahu-Venus-Moon; Compat 31.5/36 EXCELLENT; SAV total 337; Panchanga 2026-11-02 Krishna Ashtami + Rahu Kaalam 07:52–09:19; D9 Pisces) — zero console errors. Streamed Explain verified (`Done.`, text rendered, no errors). Sidecar-down path verified: `/ai/status` + `/ai/health` → 503 `{"ok":false,"detail":"AI sidecar unreachable: …"}`, UI shows `Explain this section\n(AI sidecar offline)` with the button disabled and the area empty. **Bug fixed:** `ai.js checkStatus()` required `data.ok:true`, but the sidecar reports `ok:false` until the model lazy-loads on the first Explain — a cold start would always show "offline" and never trigger the load. Now availability = HTTP 200 with `load_error == null`; cold-start Explain verified to stream (first request loads the model, then `ok:true`). `pytest tests/test_prompts.py` → 30 passed; `scripts/smoke_curl.sh` → 11 routes + `/ai/health` + `/ai/status` all 200. README notes truncation at `GGUF_MAX_TOKENS` and the 503 body. |
| 2026-11-02 | **Phase 9 (UI/UX audit) COMPLETE.** Two real bugs found by screenshotting the app: (1) `util.js el()` used `document.createElement`, so the SVG wheel was HTML-namespace elements rendering as inline text — fixed with `createElementNS`; (2) `HOUSE_POS` labels were hand-placed and 5 of 12 crossed cell borders ("4th House" sat inside the 3rd house's triangle) — `CELL_FILLS` also had duplicate cell 11≡12 and degenerate cells 6/8, rewritten to true North-Indian geometry with centroid anchoring + clamping; font-shrink fires on the three narrow triangle cells. Also: zodiac glyphs rendered as colored emoji boxes (U+FE0E added), `.score-meter`/`.score-bar`/`.mini-bar` had no CSS at all (compat score bar invisible), dead selectors `.saturn-status[?]`/`.filter-potency[?]`, 6 duplicate `SIGN_GLYPH` maps, ~90 inline `font-size` styles, 7 tables with only 1 styled, no `:focus-visible`, no `aria-current`, green badges coloring the *normal* state. All hex now in `theme.css` tokens; `badge()`/`kv()`/`glyph()` deduped into `util.js`. Verification: 8-section DOM audit clean (0 overlaps / 0 clipped / 0 page overflow / 0 sub-24px targets / 0 console errors), wheel geometry 24 labels + 9 dots all clear of the 3px stroke, Explain re-streamed after changes, `pytest` 30 passed, smoke 13 routes 200. Known gaps recorded under Phase 9. |
| 2026-11-02 | **Phase 10 (fix-all) COMPLETE.** Trigger: smoke failed on forecast + panchanga because the Open-Meteo elevation API was returning 503 (verified directly — external outage). Fixes: (1) `elevation_m` passthrough added to `ForecastBody` → `build_forecast` → `generate_forecast_window` → `get_daily_panchanga` and the forecast MCP tool — the 400 message told users to pass a field the endpoint did not accept; (2) smoke payloads now pass `elevation_m:671` → **13/13 hermetic**, no external elevation dependency; (3) deleted unused `sections/pending.js` and the unused `isAvailable` export/import; (4) added the missing Stop button (streams abort to `Stopped.` with partial text kept); (5) keyboard: Chrome's date/time internal picker Tab stop matches neither `:focus-visible` nor `:focus` on the host — `input[type=date|time]:focus-within` outline added, every Tab stop now outlines solid; (6) narrow viewport tested at 375px via a same-origin iframe: ashtakavarga overflowed the page to 737px (44rem BAV table propagating through the grid item's automatic minimum) → `.ash-grid > article { min-width: 0 }`, all 8 sections clean at 375px; (7) Lighthouse a11y 100 / best-practices 100, SEO 75 → `<meta name="description">` added; (8) README + FUNCTIONS.md document the new param. Final: `pytest` 30 passed, smoke 13/13, 15 JS syntax ok, py compile ok, desktop 8-section audit 0 errors, Explain stream + Stop both re-verified in browser. **Note:** edited CSS can be served from heuristic browser cache (no `Cache-Control` on `/app`) — reloaded pages showed stale CSS mid-test; recorded as a known gap. |

## Errors Encountered

| Error | Attempt | Resolution |
|-------|---------|------------|
| edit oldString mismatch on requirements.md | auto-download → manual-download replacement | Rewrote section with exact text read from file; fixed |
