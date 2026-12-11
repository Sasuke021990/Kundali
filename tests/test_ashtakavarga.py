"""The Ashtakavarga tables and the words the engine puts on them."""

from ashtakavarga import SAV_BENCHMARK, SIGN_NAMES, sav_bands, sav_potency


def test_every_sign_carries_the_engines_own_band():
    counts = {name: 28 for name in SIGN_NAMES}
    counts["Aries"] = 35
    counts["Pisces"] = 20
    bands = sav_bands(counts)
    assert bands["Aries"] == sav_potency(35)
    assert bands["Pisces"] == sav_potency(20)
    assert set(bands) == set(SIGN_NAMES)


def test_the_benchmark_sign_reads_as_the_benchmark():
    counts = {name: SAV_BENCHMARK for name in SIGN_NAMES}
    assert set(sav_bands(counts).values()) == {sav_potency(SAV_BENCHMARK)}
