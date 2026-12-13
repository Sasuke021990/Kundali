# GrahaGanita

Simple Planetary Math. No Guesswork.

The Expo app for the Jyotish engine. This is **Stage 1**: app shell, theme,
profiles, place entry, Today and Chart, for internal testing only. The design it
follows is [docs/mobile-app-design.md](../docs/mobile-app-design.md); the plan it
was built from is
[docs/superpowers/plans/2026-12-07-stage-1-mobile-app.md](../docs/superpowers/plans/2026-12-07-stage-1-mobile-app.md).

## What is in this stage

- Profiles: add, edit, delete, a default, and the privacy notice before anything
  about a person is sent.
- Place entry: country, state and town search, a district filter, and
  coordinates under Advanced.
- Chart: North and South Indian styles, planet table, Navamsha, Ashtakavarga,
  and a notice when the exact birth time changes the answer.
- Today: panchanga for where you are, the three daytime windows, the running
  dasha for the profile on screen, and the day it has saved when offline.

- Future: the nine chapters of the Vimshottari cycle, each opening to its
  sub-periods, the dates the forecast marks, and the Saturn transits.
- Match: the Ashtakoota score with its eight measures and the Manglik reading
  for both people, by groom and bride role.

Not built yet: backup and restore, settings and About, notifications, and any
store build. With nothing saved on the phone the app opens the profile form,
since every tab reads a chart.

## Running it

The app talks to the public API in `jyotish_api/public/`. From the repository
root, with the project's virtual environment:

```powershell
$env:JYOTISH_TOKEN_SECRET = -join ((48..57 + 97..122) | Get-Random -Count 32 | ForEach-Object { [char]$_ })
.venv\Scripts\python -m uvicorn --factory jyotish_api.public.app:from_env --host 127.0.0.1 --port 8800
```

That needs `data/places.sqlite`, which is built once from GeoNames and is about
240 MB:

```powershell
.venv\Scripts\python scripts/fetch_geonames.py
.venv\Scripts\python scripts/build_places.py
```

For a quick run without that download, point the server at a small database
built from the test fixtures. It holds six places in all - Hubli, Dharwad and
two Hosurs in Karnataka, London, and Taveuni Village in Fiji - so searching
for anywhere else correctly finds nothing, and the district and town
dropdowns have almost nothing to offer. Build the real database for any run
that exercises the place picker:

```powershell
.venv\Scripts\python -c "import sys; sys.path.insert(0,'.'); from pathlib import Path; from scripts import build_places; build_places.build(Path('tests/places/fixtures'), Path('places-fixture.sqlite'))"
$env:JYOTISH_PLACES_PATH = "places-fixture.sqlite"
```

Then the app:

```powershell
npm install
npx expo start
```

To reach a server on another machine — a phone needs this — put its address in
`mobile/.env.local`, which git ignores:

```
EXPO_PUBLIC_API_URL=http://192.168.1.10:8800
```

Start the server with `--host 0.0.0.0` for that, and allow the Windows firewall
prompt for **private networks only**.

## Checking it

```powershell
npm test          # jest, every suite
npm run typecheck # tsc --noEmit
npm run generate  # regenerate src/api/generated from jyotish_api/public/openapi.v1.json
```

`npm run generate` rewrites the API types and the Ajv validators from the
contract. Run it whenever the contract changes; never edit
`src/api/generated/` by hand.

The live smoke test runs against a real server and is skipped unless you give it
one:

```powershell
$env:JYOTISH_SMOKE_URL = "http://127.0.0.1:8800"; npm test -- live
```

## Run notes

**Live server, 7 December 2026.** Passed against the public API started as
above, on a place database built from the test fixtures rather than the full
GeoNames one: states, place search, resolve, chart, timing with that chart, and
panchanga all answered 200 and passed response validation.

**On a phone: not run.** These need a real device and the person holding it.
Each is still to be checked:

| Check | Result |
| --- | --- |
| Today loads with location allowed, and with it denied | Not run |
| A profile with a real birth place; the chart matches what you expect | Not run |
| Aeroplane mode: the saved chart opens, Today shows its dated copy | Not run |
| Dark mode and the largest system text size: nothing cut off | Not run |
| Screen reader reaches every chart house | Not run |
| Confirm card matches what was picked; Today's clock matches the phone's | Not run |

**Maestro flow: not run.** `.maestro/add-profile.yaml` is written and targets
Expo Go. Running it needs Maestro and a Java runtime installed, which this stage
did not install.
