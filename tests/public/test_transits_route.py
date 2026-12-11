"""POST /v1/transits: the long-range transit scan over the public API."""


def _body(chart, **extra):
    return {"natal_chart": chart, "as_of_date": "2026-12-09", **extra}


def _error(response):
    assert response.status_code == 400, response.text
    return response.json()["error"]


def test_the_scan_answers_every_planet(client, chart):
    response = client.post("/v1/transits", json=_body(chart, stays=2))
    assert response.status_code == 200, response.text
    result = response.json()["result"]
    assert [row["planet"] for row in result["planets"]] == ["Jupiter", "Saturn", "Rahu", "Ketu", "Mars"]
    assert all(len(row["stays"]) == 2 for row in result["planets"])
    assert result["planets"][0]["stays"][0]["is_current"]
    assert 1 <= result["planets"][0]["now"]["house_from_lagna"] <= 12


def test_one_planet_can_be_asked_for(client, chart):
    response = client.post("/v1/transits", json=_body(chart, planets=["Saturn"], stays=1))
    assert response.status_code == 200, response.text
    assert [row["planet"] for row in response.json()["result"]["planets"]] == ["Saturn"]


def test_an_as_of_date_before_birth_is_out_of_range(client, chart):
    response = client.post("/v1/transits", json={"natal_chart": chart, "as_of_date": "1980-01-01"})
    assert _error(response)["code"] == "DATE_OUT_OF_RANGE"


def test_an_as_of_date_past_the_ephemeris_is_out_of_range(client, chart):
    response = client.post("/v1/transits", json={"natal_chart": chart, "as_of_date": "2200-01-01"})
    assert _error(response)["code"] == "DATE_OUT_OF_RANGE"


def test_a_thirteenth_stay_is_invalid_input(client, chart):
    error = _error(client.post("/v1/transits", json=_body(chart, stays=13)))
    assert error["code"] == "INVALID_INPUT" and "stays" in error["message"]


def test_a_thirty_first_year_is_invalid_input(client, chart):
    error = _error(client.post("/v1/transits", json=_body(chart, years=31)))
    assert error["code"] == "INVALID_INPUT" and "years" in error["message"]


def test_an_unscanned_planet_is_invalid_input(client, chart):
    error = _error(client.post("/v1/transits", json=_body(chart, planets=["Moon"])))
    assert error["code"] == "INVALID_INPUT"


def test_an_empty_planet_list_is_invalid_input(client, chart):
    error = _error(client.post("/v1/transits", json=_body(chart, planets=[])))
    assert error["code"] == "INVALID_INPUT"


def test_an_unknown_field_is_refused(client, chart):
    error = _error(client.post("/v1/transits", json=_body(chart, horizon_years=5)))
    assert error["code"] == "INVALID_INPUT"


def test_a_far_future_as_of_date_names_the_ephemeris_wall(client, chart):
    body = {"natal_chart": chart, "as_of_date": "2140-01-01", "planets": ["Saturn"], "stays": 12}
    response = client.post("/v1/transits", json=body)
    assert response.status_code == 200, response.text
    saturn = response.json()["result"]["planets"][0]
    assert saturn["reason_code"] == "EPHEMERIS_END"
    assert saturn["stays"][-1]["end"] is None


def test_the_last_supported_day_still_answers(client, chart):
    body = {"natal_chart": chart, "as_of_date": "2149-12-31", "as_of_time": "23:00", "stays": 1}
    response = client.post("/v1/transits", json=body)
    assert response.status_code == 200, response.text
    codes = [row["reason_code"] for row in response.json()["result"]["planets"]]
    # Jupiter leaves Scorpio at 2150-01-01T00:53 IST, inside the last day, so
    # its one stay is complete; the rest run past the ephemeris.
    assert codes == [None, "EPHEMERIS_END", "EPHEMERIS_END", "EPHEMERIS_END", "EPHEMERIS_END"]
