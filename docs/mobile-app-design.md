# Mobile app design: Jyotish consumer app

Status: **APPROVED** by the four-role design review; user decisions D19 to D27 recorded. Stage 0 done; Stage 1 built, internal testing.
Dates: design 2026-12-06, review and decisions 2026-12-07.

Sections 1 to 12 are the current design. Section 13 is the history of the review.

## 1. Understanding summary

- **What:** A React Native + Expo app for iOS and Android over the existing Jyotish engine. All eight features are in scope: Kundli chart, timing (Vimshottari dasha and gochara), forecast, compatibility (Ashtakoota), Ashtakavarga, Saturn cycles, daily Panchanga, and Navamsha (D9).
- **Why:** Turn the working API and MCP engine into a public consumer product.
- **Who:** The general public, on the App Store and Play Store. Up to about 5,000 monthly users in year one.
- **Data model:** Profiles live on the device. No login and no cloud sync of our own. Birth date, time and place are mandatory.
- **Source code:** The backend stays private. This requires removing Swiss Ephemeris and `pyswisseph`, which are AGPL.
- **Key constraint:** The backend is not ready for public traffic: no rate limits, open CORS, public Nominatim and Open-Meteo calls, untyped responses and no tests.
- **Non-goals:** Accounts, offline calculation, a web app, payments, unknown or approximate birth time, rectification, the East Indian chart style, other ayanamsas, maps, and app attestation in v1.

## 2. Current project (baseline)

This section records the project as the design found it on 2026-12-06. Its counts
and line references are from that day and have moved since; Stage 0 replaced Swiss
Ephemeris with Skyfield, for example. Read the code, not these numbers.

Python engine of about 8,000 lines:

- `kundli.py` (2,641 lines): geocoding, timezones, ephemeris calls, PNG rendering, JSON export, dasha, gochara, forecast.
- `compatibility.py`, `ashtakavarga.py`, `panchanga.py`, `navamsha.py`, `saturn_cycles.py`: the other features.
- `jyotish_api/`: one FastAPI app on port 8741 with eight mounted sub-APIs and a shared `service.py`.
- `mcp_servers/`: MCP servers on ports from 8742 over the same functions.
- `data/saturn_sign_passages.json`: precomputed Saturn ingresses, 1880 to 2180.

Facts from the code that shape this design:

- Swiss Ephemeris is used in `kundli.py`, `panchanga.py` and `saturn_cycles.py`.
- Geocoding takes the first Nominatim match only (`kundli.py:375`).
- A repeated local time is rejected with no way to choose (`kundli.py:510`).
- The forecast calls Panchanga per day without elevation, which triggers Open-Meteo (`kundli.py:2497`).
- Panchanga limbs are topocentric (`panchanga.py:188-199`).
- One day without sunrise raises an error (`panchanga.py:374`).
- Routes return untyped dictionaries and accept up to 3,660 forecast days.

## 3. Assumptions

| # | Assumption |
|---|---|
| A2 | All eight features ship in v1, delivered in stages (section 9). |
| A3 | Calculations need internet. Last results stay readable offline. |
| A4 | Charts are drawn on the phone from JSON with `react-native-svg`. |
| A5 | Abuse control uses an anonymous install token, per-IP limits and server caps. No accounts and no attestation (D22). |
| A7 | The backend is one container behind HTTPS. MCP servers are not exposed to the app. |
| A8 | English first. p95 under 3 s for chart and under 1 s for Panchanga. About 99% availability, best effort. |
| A9 | One developer owns and maintains the project. |
| A10 | Birth data is sent for processing only and is not stored or logged on the server. |
| A11 | "Location mandatory" means birth place. Today uses device location, with a manual place picker if denied. |

## 4. Decision log

| # | Decision | Alternatives considered | Why |
|---|---|---|---|
| D1 | Public consumer app on both stores | Astrologer tool, personal use, prototype | User choice. |
| D2 | React Native + Expo (TypeScript) | Flutter, native, PWA | One codebase, SVG charts, fast store builds. |
| D3 | Profiles on device, no login | Cloud accounts, guest plus account | Smallest privacy burden. |
| D4 | Up to 5k monthly users | Larger tiers | One small server is enough. |
| D5 | Modern look with traditional warmth: ivory light, indigo dark, saffron or gold accent, serif headings | Cosmic dark, neutral, ornate | Readable for dense data. |
| D6 | Five tabs: Today, Chart, Future, Match, Profiles | Feature tabs, profile hub, dashboard | Matches how users think. |
| D7 | Value-first launch on Today | Form first, carousel, demo | Value before personal data. |
| D8 | Birth date and time mandatory | Unknown or approximate time | Avoids misleading charts. |
| D9 | North and South Indian chart styles, user picks | One style, add East | Covers India at low cost. |
| D10 | Birth place mandatory | None | The engine requires it. |
| D11 | Country, state, city, then a user-confirmed match | Autocomplete box | User request. Prevents wrong-city matches. |
| D12 | Worldwide places, India default | India only | Users live abroad. |
| D13 | Thin app plus hardened Python backend | On-device engine, serverless variant | Reuses the engine rules. |
| D14 | Repeated local time: ask before or after the clock change | Reject, pick automatically | Never stuck, no guessing. |
| D15 | GeoNames data inside the backend (extended by D23) | Self-hosted Nominatim, paid geocoder | No per-request cost; places stay on our server. |
| D16 | Earliest birth date 1900 (wording set by D27) | 1880, 1800 | Timezone data is usable from about 1900. |
| D17 | Inline note when the result depends on exact time | Exact margin, nothing | Honest and cheap. |
| D18 | "Person 1 (groom role)", "Person 2 (bride role)" | Groom and Bride, swap button | Works for any couple. |
| D19 | Replace Swiss Ephemeris with Skyfield (MIT) and JPL `de440s` | Publish under AGPL, buy a licence, Astronomy Engine | User wants private code. Accurate data, permissive licence. `libephemeris` rejected: AGPL. |
| D20 | Panchanga limbs geocentric; sunrise and sunset topocentric | Keep topocentric, user setting | Matches printed panchangas. |
| D21 | Jagannatha Hora (Lahiri) is the test reference; a named book or table where it has no rule | An astrologer, a book only, current engine only | Free and widely used. |
| D22 | No app attestation in v1 | Include it | Adds third parties and quotas; limits and caps bound the risk. |
| D23 | GeoNames India dump plus `cities500`; no map; nearest town or manual coordinates | `cities500` only, map pin | Village coverage and privacy. |
| D24 | Server keeps install ID, rate counters and IP logs (up to 14 days), all disclosed | Keep nothing | Needed for rate limiting. |
| D25 | Profiles are included in the phone's own backup, disclosed | Exclude | Protects users who lose a phone. |
| D26 | Future tab shows no daytime windows | Show birthplace windows | They mislead people living elsewhere. |
| D27 | State "usable from 1900, with known gaps" | "Reliable from 1900" | Honest about historic timezones. |

## 5. Architecture

```
Expo app (iOS and Android)
   |  HTTPS, JSON, install token
   v
Reverse proxy: TLS, per-IP limits
   |
   v
Jyotish API (FastAPI, one container, /v1)
   |- /place/resolve  (local GeoNames SQLite)
   |- /kundli /timing /forecast /compatibility
   |  /ashtakavarga /saturn-cycles /panchanga /navamsha
   |- ephemeris layer: Skyfield + de440s.bsp
```

### Ephemeris layer (D19)

One module owns all astronomy, so no other module imports an ephemeris library.

- Planet longitudes and retrograde speed from Skyfield and `de440s` (1849 to 2150).
- Lahiri ayanamsa, mean lunar node and ascendant implemented in our code. Skyfield is not known to provide them.
- Sunrise and sunset from Skyfield's rise and set finder. The current definition is kept: upper limb, with refraction estimated from the observer's elevation (`panchanga.py:158-177`). The finder's defaults must not be assumed to match.
- Instants are treated as UT, as the current `julday` and `calc_ut` path does. Skyfield distinguishes UTC from UT1, so the layer converts explicitly. This matters for births before 1972.
- `de440s.bsp` ships inside the production image and is never downloaded at runtime. The Dockerfile copies named files, so it must be added.
- The Saturn table is rebuilt for 1880 to 2149.
- Panchanga limbs are geocentric; sunrise and sunset are topocentric (D20).

### Backend changes

- **Install token:** issued without login. Tokens can be created freely, so per-IP limits, server caps and a forecast concurrency limit are the real control. A token failure re-issues once.
- **Rate limits (starting values):** 60 per minute per install, 300 per minute per IP, 10 per minute for place resolve and forecast, 60 per minute for picker search. The picker waits 300 ms after typing stops and needs at least 3 characters, or 1 inside a chosen district. Reply 429 with `Retry-After`.
- **Server caps:** public forecast at most 90 days. The app's forecast omits per-day Panchanga.
- **Place resolve:** takes country, state and city, or latitude and longitude. Returns candidates with name, district, distance to the nearest large town, coordinates, elevation (`dem`) and IANA timezone. Data: GeoNames India dump plus `cities500`, with alternate names. All matches are reachable.
- **Calculation routes:** take latitude, longitude, elevation and timezone, not place text. No external lookups in production. Unknown elevation uses 0 m and sets `elevation_assumed`.
- **Birth offset:** optional `utc_offset_minutes` for repeated times and the Advanced override. It affects the birth instant only.
- **Typed responses:** response models on every route. Machine-readable error codes on every 400.
- **Versioning:** `/v1` routes, additive changes only, an "update required" response for unsupported apps. Responses carry API, engine, ephemeris and timezone data versions.
- **Capacity:** worker count set from measurements; `TimezoneFinder` reused.
- **Cleanup:** CORS closed, matplotlib not imported on the server path, MCP servers left out of the production image, `tzdata` and the base image pinned.
- **Validation:** saved chart JSON sent by the app is validated before use. Body cap 64 KB.

### App modules

- `api/`: typed client generated from OpenAPI, timeouts, one retry, request deduplication, response validation.
- `store/`: SQLite `profiles` (name, birth date, time, confirmed place, timezone, `utc_offset_minutes`, default flag) and `results` (cached JSON). Included in the phone's own backup.
- `charts/`: `NorthIndianChart` and `SouthIndianChart` from the same JSON, an abbreviation key, tap targets of at least 44 points, and a table view available to everyone.
- `theme/`, `screens/`.

### Screens

- **Today:** Panchanga for the current place, current dasha for the default profile, Rahu Kaalam banner. Before sunrise it leads with the coming day and says the traditional day changes at sunrise. Elapsed windows are marked; values are labelled "at sunrise" or "now".
- **Chart:** style switch, planet table, Navamsha and Ashtakavarga.
- **Future:** dasha timeline, up to 90-day forecast with critical dates, Saturn cycles. No daytime windows.
- **Match:** pick two different profiles, roles named before the result, score with reasons, plain-language verdicts.
- **Profiles:** list, add, edit, delete, default profile, backup and restore, settings, About calculations, licences.

Every personal screen shows the profile name with a switcher. The default profile ("Me") is the first saved and can be changed.

### Add-profile flow

1. The form states that an exact time is needed. User enters name, date, time, country, state, city.
2. App calls `/place/resolve` and lists candidates with district and nearby town.
3. Confirm card shows the month in words, the time with AM, PM, noon or midnight, the place, timezone and offset.
4. If the time is repeated or nonexistent, the app explains and asks the user to choose or correct.
5. App calls `/kundli/chart`, then saves profile and chart in one transaction.
6. At the first save, a notice says the data lives on this phone and its backup.

### First launch

Explain location use before the system prompt. Show the privacy notice before the first coordinates are sent. Design the permission-denied and offline screens.

### Caching

- Natal results are treated as current until birth details or any version key changes.
- Before sunrise, Today makes two requests: the coming day (date without `at_time`) and the live view (date with `at_time` set to now).
- Today is keyed by observer place and solar day and expires at the next sunrise, or at local midnight where there is none.
- "Now" values come only from a live request and are hidden offline.
- A version change marks results stale; they stay readable and dated. A changed chart is announced.
- A Match result is keyed on both profiles.

## 6. Error handling and edge cases

| Case | Behaviour |
|---|---|
| Place not found | Suggest the present-day state or the nearest town; manual coordinates under Advanced. No guessing. |
| Several matches | All reachable, with a district filter. User must pick one. |
| Repeated local time | Ask before or after the clock change, showing both offsets in plain words. |
| Nonexistent local time | Explain the gap and ask for a corrected time. |
| Date before 1900 or in the future | Block at the date picker. |
| No sunrise (polar day or night) | Say so; show no windows. |
| 429 | "Service busy, try again in N seconds." |
| Token failure | Re-issue once, then cached data and Retry. No blocking screen. |
| Timeout or 5xx | One retry, then cached data with its date, then Retry. |
| Update required | Saved charts stay viewable. |
| Offline, Today expired | Last result with its date, no active window. |

Further cases to handle or test:

- Historic offsets (Indian local mean times, wartime +6:30, Bombay and Calcutta time): show the offset and allow the Advanced override.
- Non-Latin place input. Date and time are always sent as ISO date and 24-hour time.
- Target dates run from birth to 31 December 2149, inside the `de440s` range and the rebuilt Saturn table. A forecast may not run past that date.
- Timing uses the natal timezone and Today the current place: label which is which.
- Tithi can end soon after sunrise; the engine has no end time yet.
- Masa and festivals are not in the engine and are not shown.
- Houses with many grahas on small screens abbreviate and expand on tap.
- Backup import validates schema and size; restore merges and skips exact duplicates.
- Captive-portal HTML with status 200 is rejected by response validation.
- User-facing text for every verdict, dosha, cancellation and risk flag. No raw codes, and no mention of remedies the app does not give.

## 7. Security, privacy and licences

- HTTPS only with HSTS. No certificate pinning in v1.
- The server stores no birth data. It keeps an install identifier (deleted after 90 days unused), rate counters (24 hours) and IP addresses in proxy logs (at most 14 days). Request bodies and place text are never logged.
- No third party is in the request path. No analytics SDK that captures birth details; crash reports are scrubbed.
- Token in OS secure storage; profiles in the app sandbox. Biometric lock is deferred.
- Profiles are part of the phone's own backup. "Delete all data" wipes the app and its identifier but not operating system backups, and the privacy text says so.
- Backup export is plain JSON, with a warning.
- Non-root container, pinned dependencies, `pip-audit` in CI, secrets only in server environment variables.
- Monitoring: error rate, latency, 429 count, uptime.
- Store forms list approximate location, birth details sent for processing, install identifier and IP.
- Licences and attributions: Skyfield (MIT), jplephem (MIT), NASA NAIF data, GeoNames (CC BY 4.0), timezonefinder boundary data (ODbL). Have a lawyer read the NAIF indemnity term. `pyswisseph` must not be in requirements or the production image after Stage 0.

## 8. Testing

- **Baseline first:** before changing the ephemeris, record the current engine's outputs for many birth cases, including sign and nakshatra edges. These are test data only. Differences caused by D20 are expected and listed.
- **Reference:** Jagannatha Hora in Lahiri mode (D21). Planet longitudes, ascendant, ayanamsa and Rahu and Ketu within 0.01 degrees; sunrise and sunset within one minute; dasha dates within one day; signs and nakshatras equal except documented edge cases. Record the Jagannatha Hora settings used: mean node (as in `kundli.py:98`), Lahiri variant and sunrise definition.
- **Rule tests:** Ashtakoota, Manglik, daytime windows, Ashtakavarga totals (SAV 337), combustion and aspects, each against the named source. Review the Vashya shortcut (`compatibility.py:413-419`).
- **Edge cases:** clock gaps and repeats, polar latitudes, date limits, concurrent mixed-location requests.
- **Contract:** generated client and released schemas checked in CI.
- **App:** Jest for chart layout, component tests, Maestro for add-profile, accessibility checks.
- **Load:** against staging with the limiter off for the test source: p95 under 1 s for Panchanga and 3 s for chart at 10 requests per second with two forecasts running.

## 9. Staged delivery

1. **Stage 0A, engine migration:** baseline outputs, ephemeris layer on Skyfield, own ayanamsa, node and ascendant, geocentric Panchanga limbs, rebuilt Saturn table, remove `pyswisseph`. Exit: reference tests green.
2. **Stage 0B, backend hardening:** place resolve with a coverage check on real Indian birthplaces, coordinate routes, offset parameter, typed responses and error codes, `/v1`, install token, rate limits, closed CORS, production image. Exit: tests, rule tests against the named source, and load test pass.
3. **Stage 1:** app shell, theme, profiles, place entry, Today, Chart. Internal testing only.
4. **Stage 2:** Future tab. Built: the Vimshottari cycle as nine chapters, each opening to its antardashas; the dates the forecast marks, as spans where a condition runs for days rather than falling on one; and the three named Saturn transits. No new endpoint but `/v1/dasha`: the critical dates and the Saturn cycles both come from the forecast the Areas tab already caches. No daytime windows, by D26.
5. **Stage 3:** Match, Navamsha and Ashtakavarga polish, backup and restore, accessibility, privacy policy, store submission. Match is built: two births in named roles, the thirty-six-point total with each of the eight measures and its own figures, and the Mars reading for both people. The roles are part of the question rather than a detail of the request - `compatibility.py:374` says varna and gana are not symmetric - so a comparison is cached under the ordered pair and swapping the two fetches again. The seventh-house synastry block is not shown: it sits outside the thirty-six. Still open in this stage: backup and restore, the accessibility pass on a device, the privacy policy and store submission.

Plain-language readings (`docs/superpowers/specs/2026-12-09-plain-language-readings-design.md`) land across these: Phase 1 — the server's own labels as codes, a sentence for every value, the glossary, Today's day verdict, the ashtakavarga bands, the period card and the forecast cache — inside Stage 1; Phase 2, the rule engine over the five life areas, sits between Stage 2 and Stage 3 and reaches the app as a fourth tab on the Chart screen, ranked cards with the rules behind each one openable.

Public release only after a beta. If Stage 1 is released publicly, backup and restore move into it.

## 10. Hosting

One container on a small VM or container host with persistent disk, roughly 5 to 20 USD a month. A reverse proxy handles TLS and per-IP limits. Deploys come from CI; rollback redeploys the previous image. Staging uses the same image.

## 11. Risks

1. **Engine migration accuracy.** Own ayanamsa, node and ascendant code can be subtly wrong. Mitigation: Stage 0A baseline and reference tests before anything else.
2. **Scope** is large for one developer, and the migration adds to it. Mitigation: staged delivery.
3. **Store review** of astrology apps. Mitigation: disclaimer, privacy labels, beta.
4. **Historic timezone errors.** Mitigation: show the offset, Advanced override.
5. **Place gaps** in GeoNames. Mitigation: coverage check on real Indian birthplaces, nearest town, manual coordinates.
6. **Abuse without attestation.** Mitigation: limits, caps, monitoring; add attestation later if needed.

## 12. Open questions

Blocking the rule tests and therefore the Stage 0B exit (not the start of Stage 0A):

- Which book or table covers rules Jagannatha Hora does not.

Not blocking:

- UI languages beyond English.
- Free, ad-supported or paid.
- PNG or PDF chart sharing.
- Whether Panchanga should return a tithi end time.

## 13. Design review log

History of the review. Sections 1 to 12 already include the outcome.

### Round 1: Skeptic

| Id | Severity | Objection | Resolution |
|---|---|---|---|
| S1 | Blocker | Forecast and Today still call Open-Meteo with birth or device coordinates (`kundli.py:2497`, `panchanga.py:349`), because chart metadata carries no elevation. | Accepted. Chart metadata gains `elevation_m` and every Panchanga path passes it. The production server makes no external lookups: Nominatim and Open-Meteo are disabled, and public routes take coordinates, elevation and timezone instead of place text. If elevation is unknown, use 0 m and set `elevation_assumed`. |
| S2 | Blocker | The attestation fallback contradicts the blocking screen, lets scripts create unlimited devices, and the server still allows 3,660 forecast days. | Accepted. Unattested clients get no device identity and share a low per-IP tier. There is no blocking screen. The server caps public forecasts at 90 days. "Stateless" means no birth data is stored; attestation keys and counters live in a server SQLite file. Whether attestation is worth building in v1 stays open for the Arbiter. |
| S3 | Blocker | `cities500` can miss large Indian villages recorded with population 0, and its `elevation` column is mostly empty. | Accepted. Load the full GeoNames India dump (populated places) in addition to `cities500` for the rest of the world, and use the `dem` column for elevation. Stage 0 measures coverage against a sample of real Indian birthplaces before the dataset is final. These GeoNames properties are not yet verified. |
| S4 | Major | Panchanga uses topocentric Sun and Moon (`panchanga.py:188-196`); published panchangas are normally geocentric. | Valid. Needs a user decision before golden values are written. Recommendation: geocentric limbs, topocentric sunrise and sunset. |
| S5 | Major | The manual UTC offset override has no parameter anywhere in the design. | Accepted. One optional `utc_offset_minutes` birth parameter serves both D14 and the Advanced override. It is stored in the profile and echoed in chart metadata. It affects the birth instant only; target dates use the IANA zone. D16 now means "tzdata is usable from 1900, with known gaps", not "reliable". |
| S6 | Major | Day-based caching shows the wrong solar day around sunrise, and cached `instant` values go stale. | Accepted. Today always sends `at_time`. Cache key is observer place plus solar day, expiring at `solar_day.sunrise_next`. The active window is worked out on the device from the window times; `instant` is not cached. |
| S7 | Major | A map pin sends birth coordinates to a map provider and has no timezone or elevation. | Accepted. No map in v1. The confirm card shows place name, region, coordinates, timezone and offset as text. The fallback is "choose the nearest town", with manual latitude and longitude under Advanced; the server derives the timezone from them. |
| S8 | Major | One day without sunrise aborts the whole forecast (`panchanga.py:376`). | Accepted. That day returns a null Panchanga with a reason code and the rest of the forecast continues. All 400 responses carry a machine-readable code. |
| S9 | Minor | Cache invalidation keys are incomplete. | Accepted. Keys include API schema version, engine version and tzdata version. A Match result is keyed on both profiles. |
| S10 | Minor | Rule tests without a named authority freeze current behaviour; Vashya is a shortcut (`compatibility.py:413-419`). | Accepted. A named reference program or published table for match scores, Manglik and daytime windows is required before Stage 0 tests. Open for the user. |

### Round 2: Constraint Guardian

| Id | Severity | Objection | Resolution |
|---|---|---|---|
| C1 | Blocker | Swiss Ephemeris is AGPL or a paid professional licence, and `pyswisseph` is AGPL-3. The design ignores this, and the repo has no LICENSE file. Sources: https://www.astro.com/swisseph/swephinfo_e.htm and the `pyswisseph` `setup.py`. | Accepted. User decision required before Stage 0. Recommendation: publish the server source under AGPL-3 and link it from the app. The alternative is a paid Astrodienst licence plus replacing `pyswisseph`. Legal advice is advisable either way. |
| C2 | Major | Routes return untyped dictionaries, so generated clients and schema validation have nothing to check. | Accepted. Add response models in Stage 0. |
| C3 | Major | Play Integrity has a default daily quota of 10,000, and verification puts Google in the request path. | Accepted. Recommendation: defer attestation to after v1 and rely on an anonymous install token, per-IP limits, server caps and a concurrency limit. This changes A5, so it needs user confirmation. If attestation is kept, attest once per install, refresh without a new verdict, fall to the low tier when Google or Apple is unavailable, and disclose both. |
| C4 | Major | One uvicorn process runs forecasts synchronously; no concurrency bound or load targets. | Accepted. Set worker count from measurements, limit concurrent forecasts, reuse `TimezoneFinder`. Load test passes when p95 is under 1 s for Panchanga and under 3 s for chart at 10 requests per second with two forecasts running. |
| C5 | Major | The server will store identifiers and IP logs, which contradicts "nothing on the server to delete". | Accepted. Server stores an install identifier, rate counters, and IP addresses in proxy logs for at most 14 days. No birth data. Privacy policy, store forms and the deletion statement say so. |
| C6 | Major | 10 per minute on place lookup breaks search-as-you-type. | Accepted. Picker search gets its own limit of 60 per minute, with 300 ms debounce and a 3-character minimum. Resolve keeps 10 per minute. |
| C7 | Major | No compatibility policy for installed apps. | Accepted. Versioned `/v1` routes, additive changes only within a version, an "update required" response for unsupported apps, and CI tests against released schemas. |
| C8 | Minor | `timezonefinder` boundary data is ODbL and needs attribution. | Accepted. Add it next to the GeoNames attribution. |
| C9 | Minor | `tzdata` is unpinned and the base image floats. | Accepted. Pin the `tzdata` package and force its use, pin the image digest, and include timezone data versions in the cache key. |
| C10 | Minor | Ephemeris global state is thread-safe only on some platforms. | Accepted. Document "set mode and position in the same thread on every call" and add a concurrent mixed-location test on Linux. |

### Round 3: User Advocate

| Id | Severity | Objection | Resolution |
|---|---|---|---|
| U1 | Blocker | Same-named villages are indistinguishable, a five-row cap hides some, and former state or city names find nothing. | Accepted. Each candidate shows district and distance to the nearest large town. All matches are reachable, with a district filter. Search uses GeoNames alternate names for old city names. The no-match message says to try the present-day state. |
| U2 | Major | Nothing says whose chart, dasha or forecast is on screen. | Accepted. One profile is the default ("Me": the first saved, changeable). Every personal screen shows the profile name with a switcher. Viewing or adding another profile does not change the default. |
| U3 | Major | Engine verdict and risk codes would reach users, and role order changes the score silently. | Accepted. Plain-language text for every verdict, dosha, cancellation and flag, with the reason beside the score and no raw codes. Wording does not mention remedies the app does not give. Roles are named before the result is shown. The same profile cannot be chosen twice. |
| U4 | Major | Before sunrise the user sees yesterday's windows, and sunrise values look current. | Accepted. Before sunrise, Today leads with the coming day (its sunrise time and windows) and says the traditional day changes at sunrise. Elapsed windows are marked. Values are labelled "at sunrise" or "now". |
| U5 | Major | Users learn too late that data lives only on the phone. | Accepted. A notice appears at first save. Backup and restore move to Stage 1. Profiles are included in the operating system's own backup, and the privacy text says so (user to confirm, because it relates to D3). Restore merges and skips exact duplicates. |
| U6 | Major | Forecast shows birthplace daytime windows to people living elsewhere. | Accepted. The Future tab does not show daytime windows; they appear only on Today for the current place. The server may then omit per-day Panchanga from the app's forecast, which also reduces load (C4, S8). |
| U7 | Major | Date and time typing slips pass through confirmation. | Accepted. The confirm card shows the month in words and the time with AM, PM, noon or midnight. The form states that an exact time is needed and a guess gives a wrong chart. |
| U8 | Major | Version changes, rate limits and forced updates can take away or alarm. | Accepted. Old results stay readable and dated until replaced. A changed chart is announced. A 429 reads "service busy". Saved charts stay viewable when an update is required. Offline with an expired Today cache shows the last result with its date and no active window. |
| U9 | Minor | Charts on small phones are hard to read and tap. | Accepted. Tap targets at least 44 points, an abbreviation key, and a table view available to everyone that follows system text size. |
| U10 | Minor | Location is requested and sent before any explanation. | Accepted. Explain location use before the system prompt, show the privacy notice before the first coordinates are sent, and design the denied and offline first-run screens. |

### Round 4: Arbiter

First disposition: **REVISE**. No objection was rejected. The following revisions are required and applied. They override rounds 1 to 3.

- **Coordinates without a named place (S1, S7):** `/place/resolve` also accepts latitude and longitude, and returns the timezone and elevation (from the nearest GeoNames entry, otherwise 0 m with `elevation_assumed`). Calculation routes then take all of them.
- **Install identity (S2, C3):** every install has an identifier. Install tokens can be created freely, so per-IP limits, server caps and the concurrency limit are the real control. A token failure re-issues once, then shows cached data with Retry. There is no blocking screen.
- **Attestation:** not in v1 (Arbiter ruling, pending user confirmation).
- **Load test (C4):** run against staging with the limiter disabled for the test source.
- **Server-held data (C5):** rate counters expire after 24 hours, unused install identifiers after 90 days. "Delete all data" removes the identifier from the device.
- **Before sunrise (S6, U4):** the app requests the coming day (date without `at_time`) and the live view (date with `at_time` set to now). "Now" values come only from the live request and are hidden offline. Where there is no sunrise, the cache expires at local midnight.
- **Version changes (S9, U8):** a version change marks cached results stale; they stay readable and dated.
- **Forecast (U6, S8):** the app's forecast omits per-day Panchanga. Error codes stay.
- **Backups (U5):** "Delete all data" does not remove operating system backups, and the privacy text says so. Backup and restore stay in Stage 3, and move earlier only if Stage 1 is released to the public.

### User decisions (2026-12-07)

The pending items are recorded as D19 to D27 in section 4. The user chose Skyfield with private code for D19 and accepted the recommendation for D20 to D27.

### Final disposition

After D19, the Arbiter reviewed the engine migration and required document corrections only: the before-sunrise requests, picker debounce, birthplace coverage check, migration acceptance criteria, UT time scale, date limit, rule source, shipping the ephemeris file, and the caching wording. All are applied. Disposition: **APPROVED**, with no further review round. Skyfield and Jagannatha Hora behaviour has not been checked by running anything.
