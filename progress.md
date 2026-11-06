# Progress Log — Jyotish Kundli Web App

> Session log. Append throughout. Never delete entries.

## Session 2026-11-02

| Time | Action | Result |
|------|--------|--------|
| 1 | Explored repo (caveman-explore), read README, main.py, requirements.txt | Confirmed: 8 APIs, no LLM usage today |
| 2 | Brainstorm Qs 1–6 answered | Type=End-user Kundli site; features=ALL 8 app; stack=Vanilla JS + FastAPI static; AI=SmolLM2-360M-Instruct GGUF + llama.cpp with .env model override; UI=English; deploy=v1 public no-accounts, v2 accounts |
| 3 | Understanding Lock presented | ✅ Confirmed by user |
| 4 | Created requirements.md, task_plan.md, findings.md, progress.md | ✅ done |
| 5 | NEXT: Present 2–3 design approaches (frontend topology + AI runtime placement) | pending |

## Test results

| When | What | Result |
|------|------|--------|
| Session 1 | Import check: `jyotish_api.main` + `ai_sidecar.server` on `.venv` Py3.11 | ✅ both import ok |
| Session 1 | Live uvicorn :8741 smoke: `/` 307→/app/index.html; `/app/*` 200; `/apis` 200; `/health` `{"status":"ok"}`; `/timing/health` ok | ✅ all green |
| Session 1 | Live `POST /kundli/chart` (1998-04-10 17:25 Hubli) via uvicorn | ✅ full chart computed (metadata, lagna, 9 planets) |
| Session 1 | `uv pip install` full requirements incl. llama-cpp-python | ❌ llama-cpp-python build fails (CMake/NMake, no MSVC) — deferred to Phase 5 (prebuilt CPU wheel or docker); all other deps installed |
| Session 1 | Browser E2E, boot: tabstrip 8 tabs, birth form, kundli `muted` hint pre-birth; console clean except expected `/ai/status` 404 (pre-Phase 5) | ✅ |
| Session 1 | Browser E2E, form: 1998-04-10 17:25 Hubli → chip "Chart loaded — …Hubballi Urban Taluku…"; initially `sessionStorage.keys is not a function` → **fixed `state.js clear()`** → `Object.keys(sessionStorage)` | ✅ after fix |
| Session 1 | Browser E2E, kundli tab: initially 422 "[object Object]…" from `/kundli/chart` probe → **fixed** (422 detail stringified in `api.js`; kundli renders cached chart, no re-probe); then browser re-asked → confirmed: kundli = cached chart | ✅ after fix |
| Session 1 | Browser E2E, all 8 tabs: kundli (cached chart JSON), timing, forecast, ashtakavarga, saturn-cycles, panchanga, navamsha all render header + `Loaded from /<section>` + `.data-view` JSON; compatibility shows Phase 4 note; console shows ONLY the expected `/ai/status` 404 | ✅ all green |

## Open notes

- v2 = accounts; keep .env schema forward-compatible (e.g. add AUTH_* keys later).
- CORS tightening + AI endpoint rate-limit are v1 must-haves (public posture).
