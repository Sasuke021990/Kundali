#!/usr/bin/env bash
# One request per HTTP API, plus the health and index routes.
#
#   scripts/smoke_curl.sh                     # http://127.0.0.1:8741
#   scripts/smoke_curl.sh http://host:8741
#
# Requires the API process to be running and Nominatim access for the chart
# calls. elevation_m is passed explicitly so the run does not depend on the
# Open-Meteo elevation lookup. Exits 1 if any required route is not HTTP 200.
# The /ai/* checks are reported but do not fail the run: the AI sidecar is
# optional.
set -u

BASE="${1:-http://127.0.0.1:8741}"
BIRTH='"dob":"1998-04-10","tob":"17:25","location":"Hubli, Karnataka"'
FAIL=0

TMP="$(mktemp 2>/dev/null || echo "${TMPDIR:-/tmp}/jyotish-smoke.$$")"
trap 'rm -f "$TMP"' EXIT

body_of() {
  if [ -s "$TMP" ]; then head -c 300 "$TMP"; fi
}

check() {
  local name="$1" method="$2" path="$3" body="${4:-}" code
  if [ "$method" = "GET" ]; then
    code=$(curl -sS -o "$TMP" -w '%{http_code}' "$BASE$path" 2>/dev/null) || code=000
  else
    code=$(curl -sS -o "$TMP" -w '%{http_code}' \
      -H 'Content-Type: application/json' -d "$body" "$BASE$path" 2>/dev/null) || code=000
  fi
  if [ "$code" = "200" ]; then
    printf 'ok    %-16s %s\n' "$name" "$code"
  else
    printf 'FAIL  %-16s %s  %s\n' "$name" "$code" "$(body_of)"
    FAIL=1
  fi
}

optional() {
  local name="$1" path="$2" code
  code=$(curl -sS -o "$TMP" -w '%{http_code}' "$BASE$path" 2>/dev/null) || code=000
  if [ "$code" = "200" ]; then
    printf 'ok    %-16s %s\n' "$name" "$code"
  else
    printf 'skip  %-16s %s  (AI sidecar not reachable)\n' "$name" "$code"
  fi
}

echo "Jyotish smoke test against $BASE"

check health        GET  /health
check app           GET  /app/index.html
check apis-index    GET  /apis
check kundli        POST /kundli/chart        "{$BIRTH}"
check timing        POST /timing/telemetry    '{"target_date":"2026-10-15","target_time":"09:00","dob":"1998-04-10","tob":"17:25","location":"Hubli, Karnataka"}'
check forecast      POST /forecast/window     '{"start_date":"2026-10-01","days":7,"time":"09:00","dob":"1998-04-10","tob":"17:25","location":"Hubli, Karnataka","elevation_m":671}'
check compatibility POST /compatibility/match '{"male_dob":"1998-04-10","male_tob":"17:25","male_location":"Hubli, Karnataka","female_dob":"1990-04-02","female_tob":"06:30","female_location":"Gadag, Karnataka"}'
check ashtakavarga  POST /ashtakavarga/bindus '{"dob":"1998-04-10","tob":"17:25","location":"Hubli, Karnataka","target_date":"2026-10-15"}'
check saturn-cycles POST /saturn-cycles/track '{"as_of_date":"2026-10-07","as_of_time":"09:00","dob":"1998-04-10","tob":"17:25","location":"Hubli, Karnataka"}'
check panchanga     POST /panchanga/day       '{"date":"2026-10-15","location":"Hubli, Karnataka","elevation_m":671}'
check navamsha      POST /navamsha/chart      "{$BIRTH}"

optional ai-health /ai/health
optional ai-status /ai/status

if [ "$FAIL" -ne 0 ]; then
  echo "smoke test FAILED"
  exit 1
fi
echo "smoke test passed"
