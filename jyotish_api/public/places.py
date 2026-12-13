"""Read-only access to the place database built by scripts/build_places.py.

Place data is from GeoNames (CC BY 4.0). Nothing here goes outside the server.
"""

from __future__ import annotations

import sqlite3
import unicodedata
from contextlib import closing
from dataclasses import dataclass
from functools import cached_property
from math import cos, radians
from pathlib import Path

import numpy as np

LARGE_TOWN_POPULATION = 100_000
NEIGHBOUR_KM = 25.0
_KM_PER_DEGREE = 111.195
_EARTH_RADIUS_KM = 6371.0088


def normalise(text: str) -> str:
    """The form names are stored and searched in.

    Accents come off Latin letters only. In Indian scripts the marks are the
    vowels, so they stay. Invisible joiners from phone keyboards are dropped.
    """
    kept: list[str] = []
    latin = False
    for char in unicodedata.normalize("NFD", text.casefold()):
        category = unicodedata.category(char)
        if category == "Cf":
            continue
        if category.startswith("M"):
            if latin:
                continue
        else:
            latin = unicodedata.name(char, "").startswith("LATIN")
        kept.append(char)
    return " ".join(unicodedata.normalize("NFC", "".join(kept)).split())


@dataclass(frozen=True)
class Near:
    name: str
    distance_km: float


@dataclass(frozen=True)
class Candidate:
    id: int
    name: str
    district: str
    state: str
    country: str
    latitude: float
    longitude: float
    elevation_m: float
    elevation_assumed: bool
    timezone: str
    near: Near | None


@dataclass(frozen=True)
class Located:
    elevation_m: float
    elevation_assumed: bool
    timezone: str


def _distances_km(latitude: float, longitude: float, latitudes, longitudes):
    lat1, lat2 = radians(latitude), np.radians(latitudes)
    d_lat = lat2 - lat1
    d_lon = np.radians(longitudes) - radians(longitude)
    h = np.sin(d_lat / 2) ** 2 + cos(lat1) * np.cos(lat2) * np.sin(d_lon / 2) ** 2
    return 2 * _EARTH_RADIUS_KM * np.arcsin(np.sqrt(np.clip(h, 0.0, 1.0)))


class PlaceStore:
    def __init__(self, path: Path) -> None:
        self.path = Path(path)

    def _connect(self) -> sqlite3.Connection:
        # One connection per call: requests run on different threads.
        return sqlite3.connect(f"{self.path.resolve().as_uri()}?mode=ro", uri=True)

    @cached_property
    def _towns(self):
        with closing(self._connect()) as db:
            rows = db.execute(
                "SELECT id, name, latitude, longitude FROM places WHERE population >= ?",
                (LARGE_TOWN_POPULATION,),
            ).fetchall()
        ids = [row[0] for row in rows]
        names = [row[1] for row in rows]
        points = np.array([(row[2], row[3]) for row in rows], dtype=float).reshape(-1, 2)
        return ids, names, points[:, 0], points[:, 1]

    def _near(self, place_id: int, latitude: float, longitude: float) -> Near | None:
        ids, names, latitudes, longitudes = self._towns
        if not ids or place_id in ids:
            return None
        distances = _distances_km(latitude, longitude, latitudes, longitudes)
        closest = int(np.argmin(distances))
        return Near(names[closest], round(float(distances[closest]), 1))

    def states(self, country: str) -> list[dict[str, str]]:
        with closing(self._connect()) as db:
            rows = db.execute(
                "SELECT code, name FROM states WHERE country = ? ORDER BY name", (country,)
            ).fetchall()
        return [{"code": code, "name": name} for code, name in rows]

    def search(
        self,
        country: str,
        state: str | None,
        query: str,
        district: str | None = None,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[Candidate], int]:
        """Places whose name starts with ``query``, and how many there are in all."""
        key = normalise(query)
        if not key:
            return [], 0
        where = ["n.country = ?", "n.key >= ?", "n.key < ?"]
        values: list = [country, key, key + "\U0010ffff"]
        if state:
            where.append("n.state = ?")
            values.append(state)
        if district:
            where.append("p.district = ?")
            values.append(district)
        matched = (
            "FROM names n JOIN places p ON p.id = n.place_id "
            f"WHERE {' AND '.join(where)}"
        )
        with closing(self._connect()) as db:
            total = db.execute(f"SELECT COUNT(DISTINCT p.id) {matched}", values).fetchone()[0]
            rows = db.execute(
                "SELECT p.id, p.name, p.district, p.state_name, p.country, p.latitude, "
                f"p.longitude, p.elevation, p.timezone {matched} GROUP BY p.id "
                # Exact names first, then the larger places.
                "ORDER BY MAX(n.key = ?) DESC, p.population DESC, p.name, p.id LIMIT ? OFFSET ?",
                [*values, key, limit, offset],
            ).fetchall()
        return [self._candidate(row) for row in rows], total

    # The columns `_candidate` reads, in order. Shared so that a town listing
    # and a name search cannot drift apart in what they report about a place.
    _COLUMNS = (
        "p.id, p.name, p.district, p.state_name, p.country, p.latitude, "
        "p.longitude, p.elevation, p.timezone"
    )

    def _candidate(self, row: tuple) -> Candidate:
        return Candidate(
            id=row[0],
            name=row[1],
            district=row[2],
            state=row[3],
            country=row[4],
            latitude=row[5],
            longitude=row[6],
            elevation_m=0.0 if row[7] is None else float(row[7]),
            elevation_assumed=row[7] is None,
            timezone=row[8],
            near=self._near(row[0], row[5], row[6]),
        )

    def districts(self, country: str, state: str) -> list[str]:
        """The districts of one state, named once each and sorted.

        A place whose district is blank contributes nothing: 36,842 rows of the
        full build carry none, so a state can legitimately have no districts at
        all, and the caller is expected to skip the step rather than offer an
        empty name.
        """
        with closing(self._connect()) as db:
            rows = db.execute(
                "SELECT DISTINCT district FROM places "
                "WHERE country = ? AND state = ? AND district <> '' ORDER BY district",
                (country, state),
            ).fetchall()
        return [district for (district,) in rows]

    def towns(
        self,
        country: str,
        state: str,
        district: str,
        offset: int = 0,
        limit: int = 20,
    ) -> tuple[list[Candidate], int]:
        """Every place in one district, by name, and how many there are in all.

        A name search needs a query because it walks the `names` index; this
        walks `places` within one district instead, so there is nothing to
        search for. `places_by_district` is the index that keeps it off a full
        table scan.
        """
        where = "WHERE country = ? AND state = ? AND district = ?"
        values = (country, state, district)
        with closing(self._connect()) as db:
            total = db.execute(f"SELECT COUNT(*) FROM places {where}", values).fetchone()[0]
            rows = db.execute(
                f"SELECT {self._COLUMNS.replace('p.', '')} FROM places {where} "
                "ORDER BY name, id LIMIT ? OFFSET ?",
                (*values, limit, offset),
            ).fetchall()
        return [self._candidate(row) for row in rows], total

    def exact_count(self, country: str, state: str, name: str) -> int:
        """Places that carry exactly this name."""
        with closing(self._connect()) as db:
            return db.execute(
                "SELECT COUNT(DISTINCT place_id) FROM names "
                "WHERE country = ? AND state = ? AND key = ?",
                (country, state, normalise(name)),
            ).fetchone()[0]

    def at(self, latitude: float, longitude: float) -> Located:
        """Elevation and timezone for coordinates typed by hand."""
        from kundli import LocationDetails, _timezone_name_for

        zone = _timezone_name_for(
            LocationDetails("coordinates", "coordinates", latitude, longitude, "")
        )
        elevation = self._elevation_nearby(latitude, longitude)
        if elevation is None:
            return Located(0.0, True, zone)
        return Located(elevation, False, zone)

    def _elevation_nearby(self, latitude: float, longitude: float) -> float | None:
        lat_span = NEIGHBOUR_KM / _KM_PER_DEGREE
        lon_span = min(180.0, lat_span / max(cos(radians(latitude)), 0.01))
        low, high = longitude - lon_span, longitude + lon_span
        # A box that crosses the date line is two ranges.
        ranges = [(max(low, -180.0), min(high, 180.0))]
        if low < -180.0:
            ranges.append((low + 360.0, 180.0))
        if high > 180.0:
            ranges.append((-180.0, high - 360.0))
        rows = []
        with closing(self._connect()) as db:
            for west, east in ranges:
                rows += db.execute(
                    "SELECT latitude, longitude, elevation FROM places "
                    "WHERE latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ? "
                    "AND elevation IS NOT NULL",
                    (latitude - lat_span, latitude + lat_span, west, east),
                ).fetchall()
        if not rows:
            return None
        points = np.array(rows, dtype=float)
        distances = _distances_km(latitude, longitude, points[:, 0], points[:, 1])
        closest = int(np.argmin(distances))
        return float(points[closest, 2]) if distances[closest] <= NEIGHBOUR_KM else None
