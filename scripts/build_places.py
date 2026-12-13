"""Build data/places.sqlite from the GeoNames files in data/geonames/.

India comes from the full country file, so villages are included. Every other
country comes from cities500. Run scripts/fetch_geonames.py first.

A database built before places_by_district existed needs it once, or listing a
district's towns is a full scan of every place plus a temporary sort:

    CREATE INDEX IF NOT EXISTS places_by_district
        ON places (country, state, district, name);

That takes seconds on an existing file. A fresh build carries it already.
"""

from __future__ import annotations

import os
import sqlite3
import sys
from collections.abc import Iterator
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from jyotish_api.public.places import normalise  # noqa: E402

# Historical, abandoned and destroyed places.
_SKIP_CODES = frozenset({"PPLH", "PPLQ", "PPLW"})
_UNKNOWN_DEM = "-9999"

_SCHEMA = """
CREATE TABLE places (
    id INTEGER PRIMARY KEY, name TEXT, country TEXT, state TEXT, state_name TEXT,
    district TEXT, latitude REAL, longitude REAL, elevation REAL, timezone TEXT,
    population INTEGER
);
CREATE TABLE names (key TEXT, country TEXT, state TEXT, place_id INTEGER);
CREATE TABLE states (country TEXT, code TEXT, name TEXT);
"""

_INDEXES = """
CREATE INDEX names_by_state ON names (country, state, key);
CREATE INDEX names_by_country ON names (country, key);
CREATE INDEX places_by_point ON places (latitude, longitude);
CREATE INDEX places_by_district ON places (country, state, district, name);
CREATE INDEX places_by_population ON places (population);
CREATE INDEX states_by_country ON states (country);
"""


def _rows(path: Path) -> Iterator[list[str]]:
    with path.open(encoding="utf-8") as handle:
        for line in handle:
            yield line.rstrip("\n").split("\t")


def _codes(path: Path) -> dict[str, str]:
    return {row[0]: row[1] for row in _rows(path) if len(row) > 1}


def _populated(source: Path) -> Iterator[list[str]]:
    for filename, india in (("IN.txt", True), ("cities500.txt", False)):
        for row in _rows(source / filename):
            if len(row) != 19 or row[6] != "P" or row[7] in _SKIP_CODES:
                continue
            if (row[8] == "IN") == india:
                yield row


def build(source_dir: Path, out: Path) -> None:
    source_dir, out = Path(source_dir), Path(out)
    states = _codes(source_dir / "admin1CodesASCII.txt")
    districts = _codes(source_dir / "admin2Codes.txt")
    out.parent.mkdir(parents=True, exist_ok=True)
    partial = out.with_name(out.name + ".partial")
    partial.unlink(missing_ok=True)
    with closing(sqlite3.connect(partial)) as db:
        db.executescript(_SCHEMA)
        for row in _populated(source_dir):
            place_id, name, country, state = int(row[0]), row[1], row[8], row[10]
            db.execute(
                "INSERT OR IGNORE INTO places VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                (
                    place_id,
                    name,
                    country,
                    state,
                    states.get(f"{country}.{state}", ""),
                    districts.get(f"{country}.{state}.{row[11]}", ""),
                    float(row[4]),
                    float(row[5]),
                    None if row[16] in ("", _UNKNOWN_DEM) else float(row[16]),
                    row[17],
                    int(row[14] or 0),
                ),
            )
            keys = {normalise(value) for value in (name, row[2], *row[3].split(","))}
            db.executemany(
                "INSERT INTO names VALUES (?,?,?,?)",
                [(key, country, state, place_id) for key in keys if key],
            )
        db.executemany(
            "INSERT INTO states VALUES (?,?,?)",
            [(*code.split(".", 1), name) for code, name in states.items() if "." in code],
        )
        db.executescript(_INDEXES)
        db.commit()
    os.replace(partial, out)


def main() -> None:
    import time

    out = ROOT / "data" / "places.sqlite"
    started = time.perf_counter()
    build(ROOT / "data" / "geonames", out)
    with closing(sqlite3.connect(out)) as db:
        places = db.execute("SELECT COUNT(*) FROM places").fetchone()[0]
    print(
        f"Wrote {out}: {places} places, {out.stat().st_size / 1e6:.0f} MB, "
        f"{time.perf_counter() - started:.0f} s"
    )


if __name__ == "__main__":
    main()
