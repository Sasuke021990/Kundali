"""Rules of the system, checked against what the texts require.

Only the Ashtakavarga total is here so far; see README.md for the rest.
"""

from __future__ import annotations

from ashtakavarga import compute_ashtakavarga
from kundli import compute_chart_at, kundli_as_dict


def test_sarvashtakavarga_of_every_baseline_chart_totals_337(baseline):
    for case in baseline["charts"]:
        chart = compute_chart_at(
            case["dob"],
            case["tob"],
            latitude=case["latitude"],
            longitude=case["longitude"],
            timezone_name=case["timezone"],
            elevation_m=case["elevation_m"],
        )
        result = compute_ashtakavarga(kundli_as_dict(chart))
        assert sum(result["sarvashtakavarga"].values()) == 337, case["id"]
