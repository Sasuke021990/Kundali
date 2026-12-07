"""All astronomy for the engine, built on Skyfield and JPL DE440s.

Instants are Julian days in UT. The kernel is read from ``data/de440s.bsp``;
nothing here downloads it.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path

from skyfield.api import load, load_file

EPHEMERIS_PATH = Path(__file__).resolve().parent / "data" / "de440s.bsp"

_J2000_JD = 2451545.0
_J2000 = datetime(2000, 1, 1, 12, tzinfo=timezone.utc)
_FIRST_JD = 2396758.5  # 1850-01-01
_LAST_JD = 2506331.5  # 2150-01-01

# Lahiri ayanamsa at J2000, in degrees. This one value fixes the sidereal zero
# point; every other date follows from precession.
AYANAMSA_J2000 = 23.857092353708822


class EphemerisError(ValueError):
    """An astronomical value could not be produced."""


@lru_cache(maxsize=1)
def _load():
    if not EPHEMERIS_PATH.is_file():
        raise EphemerisError(
            f"Ephemeris file {EPHEMERIS_PATH} is missing. "
            "Run scripts/fetch_ephemeris.py to install it."
        )
    return load.timescale(), load_file(str(EPHEMERIS_PATH))


def _check_range(jd_ut: float) -> None:
    if not _FIRST_JD <= jd_ut <= _LAST_JD:
        raise EphemerisError(
            f"Julian day {jd_ut:.1f} is outside the supported ephemeris range "
            "1850-01-01 to 2150-01-01."
        )


def julian_day(moment: datetime) -> float:
    """Return the Julian day of a timezone-aware datetime."""
    if moment.utcoffset() is None:
        raise EphemerisError("A timezone-aware datetime is required.")
    return _J2000_JD + (moment - _J2000) / timedelta(days=1)


def datetime_from_julian_day(jd_ut: float) -> datetime:
    """Return the UTC datetime of a Julian day."""
    return _J2000 + timedelta(days=jd_ut - _J2000_JD)


def lahiri_ayanamsa(jd_ut: float) -> float:
    """Return the Lahiri ayanamsa in degrees."""
    _check_range(jd_ut)
    timescale, _kernel = _load()
    centuries = (timescale.ut1_jd(jd_ut).tt - _J2000_JD) / 36525.0
    precession_arcsec = (  # IAU 2006 general precession in longitude
        5028.796195 * centuries
        + 1.1054348 * centuries**2
        + 0.00007964 * centuries**3
    )
    return AYANAMSA_J2000 + precession_arcsec / 3600.0
