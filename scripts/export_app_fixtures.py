"""Record real API responses as fixtures for the mobile app's tests.

Run it after changing a route or a response model, then review the diff:

    .venv/Scripts/python scripts/export_app_fixtures.py

Nothing here touches the network. The place database is built from the files in
tests/places/fixtures, and planetary positions come from data/de440s.bsp.

Each fixture is ``{"status": <int>, "body": <json>}`` so the app's tests can
replay a real answer, headers aside.
"""

from __future__ import annotations

import json
import sys
import tempfile
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "scripts"))

from fastapi.testclient import TestClient  # noqa: E402

import build_places  # noqa: E402
from jyotish_api.public.app import create_app  # noqa: E402
from jyotish_api.public.settings import Settings  # noqa: E402

OUT = ROOT / "mobile" / "src" / "api" / "__fixtures__"
SECRET = "fixture-export-secret-0123456789abcdef"

# The Gadag birth the engine's own baseline uses.
BIRTH: dict[str, Any] = {
    "dob": "1990-04-02",
    "tob": "06:30",
    "latitude": 15.4298,
    "longitude": 75.6297,
    "timezone": "Asia/Kolkata",
    "place_name": "Gadag, Karnataka, India",
}


# A second birth, for the one route that needs two charts. Deliberately a
# different Moon sign and nakshatra from the Gadag birth: a compatibility
# fixture recorded from one chart against itself would score every measure on a
# pair that cannot differ, and six of the eight compare the two Moons.
PARTNER: dict[str, Any] = {
    "dob": "1992-11-17",
    "tob": "21:10",
    "latitude": 15.3647,
    "longitude": 75.124,
    "timezone": "Asia/Kolkata",
    "place_name": "Hubli, Dharwad, Karnataka, India",
}


class Recorder:
    def __init__(self, out: Path) -> None:
        self.out = out
        self.out.mkdir(parents=True, exist_ok=True)
        self.written: list[str] = []

    def save(self, name: str, response: Any, expect: int) -> dict[str, Any]:
        if response.status_code != expect:
            raise SystemExit(
                f"{name}: expected HTTP {expect}, got {response.status_code}: {response.text[:400]}"
            )
        body = response.json()
        text = json.dumps({"status": response.status_code, "body": body}, indent=2, sort_keys=True)
        (self.out / f"{name}.json").write_text(text + "\n", encoding="utf-8", newline="\n")
        self.written.append(name)
        return body


def main() -> None:
    with tempfile.TemporaryDirectory() as folder:
        work = Path(folder)
        places = work / "places.sqlite"
        build_places.build(ROOT / "tests" / "places" / "fixtures", places)
        settings = Settings(
            token_secret=SECRET,
            places_path=places,
            limits_path=work / "limits.sqlite",
            # One export sends more than a minute's allowance.
            limit_exempt_ips=frozenset({"testclient"}),
        )
        client = TestClient(create_app(settings))
        record = Recorder(OUT)

        install = record.save("install", client.post("/v1/install"), 200)
        client.headers["Authorization"] = f"Bearer {install['result']['token']}"

        record.save("states", client.get("/v1/places/states", params={"country": "IN"}), 200)
        record.save(
            "search",
            client.post("/v1/places/search", json={"country": "IN", "state": "19", "query": "hosur"}),
            200,
        )
        record.save(
            "resolve",
            client.post(
                "/v1/place/resolve",
                json={"latitude": BIRTH["latitude"], "longitude": BIRTH["longitude"]},
            ),
            200,
        )

        chart = record.save("chart", client.post("/v1/kundli/chart", json=BIRTH), 200)
        natal = chart["result"]

        record.save(
            "timing",
            client.post(
                "/v1/timing",
                json={"natal_chart": natal, "target_date": "2026-12-07", "target_time": "09:00"},
            ),
            200,
        )
        record.save(
            "dasha",
            client.post(
                "/v1/dasha",
                json={"natal_chart": natal, "as_of_date": "2026-12-07", "as_of_time": "09:00"},
            ),
            200,
        )

        partner = record.save("chart-partner", client.post("/v1/kundli/chart", json=PARTNER), 200)
        record.save(
            "compatibility",
            client.post(
                "/v1/compatibility",
                json={"person1_chart": partner["result"], "person2_chart": natal},
            ),
            200,
        )

        # 14 days, not the app's 90: the fixture exists to pin the shape of
        # ForecastDay (risk flags, tara code) and the reshaped ashtakavarga,
        # and 90 days of timeline would be a megabyte of repetition.
        record.save(
            "forecast",
            client.post(
                "/v1/forecast",
                json={
                    "natal_chart": natal,
                    "start_date": "2026-12-07",
                    "time": "09:00",
                    "days": 14,
                },
            ),
            200,
        )

        here = {
            "latitude": BIRTH["latitude"],
            "longitude": BIRTH["longitude"],
            "timezone": BIRTH["timezone"],
        }
        record.save(
            "panchanga-day", client.post("/v1/panchanga", json={"date": "2026-12-07", **here}), 200
        )
        record.save(
            "panchanga-now",
            client.post("/v1/panchanga", json={"date": "2026-12-07", "at_time": "12:00:00", **here}),
            200,
        )
        # Svalbard in midwinter: the Sun does not rise.
        record.save(
            "panchanga-no-sunrise",
            client.post(
                "/v1/panchanga",
                json={
                    "date": "2026-12-21",
                    "latitude": 78.22,
                    "longitude": 15.65,
                    "timezone": "Arctic/Longyearbyen",
                },
            ),
            200,
        )

        # The hour that repeats when New York's clocks go back.
        record.save(
            "error-ambiguous",
            client.post(
                "/v1/kundli/chart",
                json={
                    "dob": "2021-11-07",
                    "tob": "01:30",
                    "latitude": 40.7128,
                    "longitude": -74.006,
                    "timezone": "America/New_York",
                },
            ),
            400,
        )

        broken = json.loads(json.dumps(natal))
        del broken["lagna"]["sign"]
        record.save(
            "error-invalid-chart",
            client.post(
                "/v1/timing",
                json={"natal_chart": broken, "target_date": "2026-12-07", "target_time": "09:00"},
            ),
            400,
        )

        record.save(
            "error-unauthorized",
            client.post(
                "/v1/kundli/chart",
                json=BIRTH,
                headers={"Authorization": "Bearer not-a-real-token"},
            ),
            401,
        )

    print(f"Wrote {len(record.written)} fixtures to {OUT}:")
    for name in record.written:
        print(f"  {name}")


if __name__ == "__main__":
    main()
