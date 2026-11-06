# Requirements — Jyotish Kundli Web App (v1)

> Validated design requirements from brainstorming. Status: **confirmed 2026-11-02**

## 1. Vision

A public end-user Kundli website that turns the 8 deterministic Jyotish JSON APIs
into readable, visual pages, with an optional on-device AI summarizer that
explains each section in plain English.

## 2. Scope

### Features (v1 — ALL from the 8 APIs)

| # | Feature | Backend API | UI Presentation |
|---|---------|-------------|-----------------|
| 1 | Natal Kundli chart + houses + 9 grahas | `POST /kundli/chart` | North-Indian diamond wheel + graha cards |
| 2 | Current dasha, transits, Tara Bala, Chandrashtama | `POST /timing/telemetry` | Dasha progress card + transit table |
| 3 | Forecast timeline (critical windows, major transits) | `POST /forecast/window` | Scrollable day-by-day timeline, flags highlighted |
| 4 | Compatibility (Ashtakoota, Manglik, synastry) | `POST /compatibility/match` | Score meter, guna breakdown, two-person form |
| 5 | Ashtakavarga (BAV/SAV bindus transit filter) | `POST /ashtakavarga/bindus` | Bindus grid + transit filter panel |
| 6 | Saturn cycles (Sade Sati, Kantaka, Ashtama Shani) | `POST /saturn-cycles/track` | Phase cards with next-ingress dates |
| 7 | Daily Panchanga (sunrise/sunset + Rahu Kaalam etc.) | `POST /panchanga/day` | Day panel with inauspicious-window clocks |
| 8 | Navamsha D9 (dignity, Vargottama, Pushkara) | `POST /navamsha/chart` | D9 table with dignity badges |

### AI Summarizer

- Small LLM, < 700 MB, runs on plain CPU, no GPU requirement.
- Default model: **SmolLM2-360M-Instruct GGUF (Q4_K_M, ~250 MB)** via llama.cpp.
- Runtime: llama-cpp-python in a separate **AI sidecar process** (port 8750)
  following the `mcp_servers/runtime.py` pattern. Crash-isolated from the web/API.
- **Fully configurable** via `.env` — operator can point to any GGUF model:
  `GGUF_MODEL_PATH`, `GGUF_N_CTX`, `GGUF_N_THREADS`, `GGUF_N_GPU_LAYERS`,
  `GGUF_MAX_TOKENS`, `GGUF_TEMPERATURE`, `AI_RATE_LIMIT`, etc.

### Model management (manual, by design — NO automation)

- **No download script, no auto-fetch.** The operator downloads the GGUF
  themselves (e.g. SmolLM2-360M-Instruct Q4_K_M from Hugging Face, saved anywhere on disk),
  then sets `GGUF_MODEL_PATH` in `.env` to that file.
- Sidecar validates the path at boot and fails out with a clear message
  (`GGUF_MODEL_PATH not found: <path>`) if the file is missing — no silent
  fallbacks, matching this repo's "does not substitute values" posture.
- Model load is lazy on first `/explain` request, so local dev without the
  model can still run the astrology side.
- README documents: exact HF-repo URLs, expected file sizes (~400–700 MB), and
  the env fields.
- Summaries are **on-demand per section** ("Explain this section" button), streamed to UI (SSE).
- Never auto-run; one request = one summary; no background jobs.

## 3. Architecture Constraints

- Frontend: **Vanilla JS**, zero build step, zero npm. FastAPI serves static files.
- Reuses existing Jyotish functions untouched — read-only composition over the 8 APIs.
- Browser never talks to the AI sidecar directly; the 8741 app proxies `/ai/*`
  to the sidecar (same-origin, no CORS for AI).
- Sensitive data: birth inputs stay in the browser session; no server-side persistence.

## 4. Non-Goals (v1)

- Accounts, auth, saved profiles, payments (planned **v2**: accounts).
- Localization beyond English (no Hindi/Kannada UI in v1).
- Mobile native apps, push notifications, cron/dashboards.
- Any change to the Jyotish computation modules (`kundli.py`, etc.).

## 5. Non-Functional Requirements

| Dimension | v1 target |
|-----------|-----------|
| Performance | Astrology API response ≤ 2 s typical; AI first token ≤ ~15 s (CPU), streaming shown |
| Scale | Small public traffic; single container; no horizontal scaling yet |
| Security | Public read-only site, no accounts; CORS restricted to own origin; rate-limit AI endpoint |
| Reliability | Degraded mode: if the model fails to load, astrology pages still work; AI features show "unavailable" |
| Maintainability | One `.env` reconfigures the summarizer; frontend is plain ES modules |

## 6. Open Items (decided during design)

- Chart rendering approach (SVG wheel vs. canvas) — see design phase.
- AI gateway port/organizing prefix for the web app.
