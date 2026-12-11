"""Load test the public API: charts, panchangas, transit scans and dasha tables while forecasts run.

    python scripts/load_test.py --base-url http://127.0.0.1:8800 --seconds 60 --rps 10 --forecasts 2

The server must not rate limit this machine: set JYOTISH_LIMIT_EXEMPT_IPS to the
address the server sees. Exit code 1 means a target was missed or a request failed.
Standard library only.
"""

from __future__ import annotations

import argparse
import json
import math
import threading
import time
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta

# 95th percentile, in milliseconds, that a route must stay under.
LIMITS_MS = {"panchanga": 1000.0, "chart": 3000.0, "transits": 3000.0, "dasha": 1000.0}
PATHS = {
    "panchanga": "/v1/panchanga",
    "chart": "/v1/kundli/chart",
    "transits": "/v1/transits",
    "dasha": "/v1/dasha",
    "forecast": "/v1/forecast",
}
PLACE = {"latitude": 15.4298, "longitude": 75.6297, "elevation_m": 650, "timezone": "Asia/Kolkata"}


def percentile(values: list[float], rank: float) -> float:
    """Nearest-rank percentile: an actual measurement, never an interpolation."""
    ordered = sorted(values)
    return ordered[max(0, math.ceil(rank * len(ordered) / 100) - 1)]


def judge(timings: dict[str, list[float]], errors: dict[str, int]) -> int:
    slow = any(
        not timings.get(route) or percentile(timings[route], 95) >= limit
        for route, limit in LIMITS_MS.items()
    )
    return 1 if slow or any(errors.values()) else 0


def post(url: str, body: dict | None, token: str | None = None) -> tuple[int, bytes]:
    """Return the status, or 0 when no answer came."""
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode() if body is not None else b""
    request = urllib.request.Request(url, data=data, headers=headers, method="POST")
    try:
        with urllib.request.urlopen(request, timeout=120) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.read()
    except OSError:
        return 0, b""


def body_for(route: str, index: int, natal_chart: dict | None = None) -> dict:
    # A different day each time, so no two requests are the same calculation.
    day = (date(2027, 1, 1) + timedelta(days=index % 700)).isoformat()
    if route == "transits":
        return {"natal_chart": natal_chart, "as_of_date": day, "stays": 4}
    if route == "dasha":
        return {"natal_chart": natal_chart, "as_of_date": day}
    if route == "chart":
        born = date(1970, 1, 1) + timedelta(days=index * 37 % 15000)
        return {"dob": born.isoformat(), "tob": "06:30", "place_name": "load test", **PLACE}
    return {"date": day, **PLACE}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--base-url", required=True)
    parser.add_argument("--seconds", type=float, default=60)
    parser.add_argument("--rps", type=float, default=10)
    parser.add_argument("--forecasts", type=int, default=2)
    options = parser.parse_args(argv)
    base = options.base_url.rstrip("/")

    status, answer = post(f"{base}/v1/install", None)
    if status != 200:
        print(f"Could not get an install token: HTTP {status}")
        return 1
    token = json.loads(answer)["result"]["token"]
    status, answer = post(base + PATHS["chart"], body_for("chart", 0), token)
    if status != 200:
        print(f"Could not calculate the chart the forecasts use: HTTP {status}")
        return 1
    natal = json.loads(answer)["result"]
    forecast = {"natal_chart": natal, "start_date": "2027-01-01", "days": 90}

    timings: dict[str, list[float]] = defaultdict(list)
    errors: dict[str, int] = defaultdict(int)
    statuses: Counter = Counter()
    lock = threading.Lock()
    done = threading.Event()

    def call(route: str, body: dict, due: float) -> None:
        status, _ = post(base + PATHS[route], body, token)
        # Timed from when it was due, so a queue in front of the server counts.
        elapsed = (time.perf_counter() - due) * 1000
        with lock:
            timings[route].append(elapsed)
            if status != 200:
                errors[route] += 1
                statuses[status] += 1

    def forecasts_back_to_back() -> None:
        while not done.is_set():
            call("forecast", forecast, time.perf_counter())

    background = [threading.Thread(target=forecasts_back_to_back) for _ in range(options.forecasts)]
    for thread in background:
        thread.start()
    started = time.perf_counter()
    with ThreadPoolExecutor(max_workers=128) as pool:
        for index in range(int(options.seconds * options.rps)):
            due = started + index / options.rps
            time.sleep(max(0.0, due - time.perf_counter()))
            route = ("panchanga", "chart", "transits", "dasha")[index % 4]
            pool.submit(call, route, body_for(route, index, natal), due)
    done.set()
    for thread in background:
        thread.join()

    for route in PATHS:
        values = timings.get(route)
        if values:
            print(
                f"{route:10} n={len(values):5}  p50={percentile(values, 50):7.0f} ms  "
                f"p95={percentile(values, 95):7.0f} ms  errors={errors[route]}"
            )
    if statuses:
        print("failed statuses (0 = no answer):", dict(statuses))
    verdict = judge(timings, errors)
    print("PASS" if verdict == 0 else "FAIL")
    return verdict


if __name__ == "__main__":
    raise SystemExit(main())
