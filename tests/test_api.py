"""Every HTTP route answers with JSON, and bad input is a 400, not a crash."""

import pytest
from fastapi.testclient import TestClient

from jyotish_api.main import app

BIRTH = {"dob": "1990-04-02", "tob": "06:30", "location": "gadag"}

ROUTES = [
    ("/kundli/chart", BIRTH),
    ("/timing/telemetry", {**BIRTH, "target_date": "2026-12-07"}),
    ("/forecast/window", {**BIRTH, "start_date": "2026-12-07", "days": 2}),
    (
        "/compatibility/match",
        {
            "male_dob": "1990-04-02",
            "male_tob": "06:30",
            "male_location": "gadag",
            "female_dob": "1998-04-10",
            "female_tob": "17:25",
            "female_location": "hubli",
        },
    ),
    ("/ashtakavarga/bindus", {**BIRTH, "target_date": "2026-12-07"}),
    ("/navamsha/chart", BIRTH),
    ("/panchanga/day", {"date": "2026-12-07", "location": "gadag", "at_time": "10:00"}),
    ("/saturn-cycles/track", {**BIRTH, "as_of_date": "2026-12-07"}),
]


@pytest.fixture
def client(offline_geocoder, offline_elevation):
    return TestClient(app, raise_server_exceptions=False)


@pytest.mark.parametrize("path,body", ROUTES, ids=[path for path, _body in ROUTES])
def test_route_answers(client, path, body):
    response = client.post(path, json=body)
    assert response.status_code == 200, response.text[:300]
    assert response.json()


@pytest.mark.parametrize(
    "path,body,message",
    [
        ("/kundli/chart", {**BIRTH, "dob": "1840-06-01"}, "supported ephemeris range"),
        ("/panchanga/day", {"date": "2160-01-05", "location": "gadag"}, "supported ephemeris range"),
        ("/saturn-cycles/track", {**BIRTH, "as_of_date": "2160-01-05"}, "Saturn table"),
        (
            "/panchanga/day",
            {"date": "2026-12-07", "location": "gadag", "elevation_m": 50000},
            "Elevation must be",
        ),
        ("/panchanga/day", {"date": "2026-12-07", "location": "longyearbyen"}, "No topocentric sunrise"),
    ],
)
def test_bad_input_is_a_400(client, path, body, message):
    response = client.post(path, json=body)
    assert response.status_code == 400, response.text[:300]
    assert message in response.json()["detail"]
