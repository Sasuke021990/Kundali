"""KP (Krishnamurti Paddhati): ayanamsa, Placidus cusps and sub lords.

The reference values come from Jagannatha Hora; `tests/reference/README.md`
records the settings they were read under.
"""

from __future__ import annotations

from datetime import datetime, timezone

import pytest

import ephemeris

# The Gadag baseline birth, 1990-04-02 06:30 in Asia/Kolkata.
GADAG_JD = ephemeris.julian_day(datetime(1990, 4, 2, 1, 0, tzinfo=timezone.utc))


def test_kp_ayanamsa_matches_the_krishnamurti_anchor():
    assert ephemeris.kp_ayanamsa(2415020.0) == pytest.approx(22.363889, abs=1e-6)


def test_kp_ayanamsa_sits_behind_lahiri_by_the_gap_jagannatha_hora_shows():
    gap = ephemeris.lahiri_ayanamsa(GADAG_JD) - ephemeris.kp_ayanamsa(GADAG_JD)
    assert gap == pytest.approx(0.096603, abs=0.0001)


def test_kp_ayanamsa_rejects_a_date_outside_the_ephemeris():
    with pytest.raises(ValueError):
        ephemeris.kp_ayanamsa(2396758.0)
