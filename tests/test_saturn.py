import json
from datetime import datetime
from pathlib import Path

TESTS = Path(__file__).parent
TABLE = TESTS.parent / "data" / "saturn_sign_passages.json"
OLD_TABLE = TESTS / "baseline" / "saturn_swiss.json"


def _load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def test_table_header():
    table = _load(TABLE)
    assert table["ephemeris"] == "JPL DE440s"
    assert table["end_utc"].startswith("2150-01-01")


def test_ingresses_match_old_table():
    old = [p for p in _load(OLD_TABLE)["passages"] if p["start_utc"] < "2149"]
    new = _load(TABLE)["passages"]
    assert len(new) >= len(old)
    for previous, current in zip(old, new):
        assert previous["sign_number"] == current["sign_number"], previous["start_utc"]
        delta = datetime.fromisoformat(current["start_utc"]) - datetime.fromisoformat(
            previous["start_utc"]
        )
        assert abs(delta.total_seconds()) <= 86400, previous["start_utc"]
