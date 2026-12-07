import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_no_swiss_ephemeris_in_shipped_code():
    files = [
        *ROOT.glob("*.py"),
        *ROOT.glob("jyotish_api/*.py"),
        *ROOT.glob("mcp_servers/*.py"),
        ROOT / "requirements.txt",
        ROOT / "Dockerfile",
    ]
    offenders = [
        f.name
        for f in files
        if re.search(r"swiss.?eph|libephemeris", f.read_text(encoding="utf-8"), re.I)
    ]
    assert offenders == []


def test_dockerfile_ships_the_ephemeris():
    text = (ROOT / "Dockerfile").read_text(encoding="utf-8")
    assert "ephemeris.py" in text and "fetch_ephemeris.py" in text
