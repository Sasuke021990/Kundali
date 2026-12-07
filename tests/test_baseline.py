def test_baseline_is_complete(baseline):
    assert len(baseline["charts"]) == 10
    assert len(baseline["raw"]) > 75
    assert all("chart" in c and "timing" in c for c in baseline["charts"])
    gadag = next(c for c in baseline["charts"] if c["id"] == "gadag")
    assert gadag["chart"]["planets"]["Mars"]["sign"] == "Capricorn"
