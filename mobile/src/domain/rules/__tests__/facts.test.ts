import chartFixture from '../../../api/__fixtures__/chart.json';
import timingFixture from '../../../api/__fixtures__/timing.json';
import type { NatalChartResult, TimingResult } from '../../../api/client';
import { signBand } from '../families/signBand';
import { chartFacts, HOUSE_NUMBERS } from '../facts';

const CHART = chartFixture.body.result as unknown as NatalChartResult;
const TIMING = timingFixture.body.result as unknown as TimingResult;

describe('the facts a chart states', () => {
  it('reads the occupants and the sign of every house from the chart', () => {
    const facts = chartFacts(CHART, TIMING);
    expect(facts.occupants[1]).toEqual(CHART.houses['1'].planets);
    expect(facts.signOfHouse[1]).toBe(CHART.houses['1'].sign);
    for (const house of HOUSE_NUMBERS) {
      expect(facts.signOfHouse[house]).toBe(CHART.houses[String(house)].sign);
    }
  });

  it('inverts lord_of_houses so a house can name its lord', () => {
    const facts = chartFacts(CHART, TIMING);
    for (const [planet, houses] of Object.entries(facts.housesRuledBy)) {
      for (const house of houses) expect(facts.lordOf[house]).toBe(planet);
    }
  });

  it('gives all twelve houses a lord, because the seven of them cover the zodiac', () => {
    const facts = chartFacts(CHART, TIMING);
    for (const house of HOUSE_NUMBERS) expect(facts.lordOf[house]).toBeTruthy();
  });

  it('carries each planet the words the chart used for it', () => {
    const facts = chartFacts(CHART, TIMING);
    expect(facts.dignity.Mars).toBe(CHART.planets.Mars.dignity);
    expect(facts.combust.Mars).toBe(CHART.planets.Mars.is_combust);
    expect(facts.retrograde.Mars).toBe(CHART.planets.Mars.is_retrograde);
    expect(facts.aspectsOnto[2]).toContain('Mars');
  });

  it('reads the navamsha from the chart it is embedded in', () => {
    const facts = chartFacts(CHART, TIMING);
    expect(facts.d9Dignity.Mars).toBe(CHART.navamsha_d9.planets.Mars.d9_dignity);
    expect(facts.vargottama.Mars).toBe(CHART.navamsha_d9.planets.Mars.is_vargottama);
  });

  it('leaves the dasha lords null when no timing is saved', () => {
    const facts = chartFacts(CHART, null);
    expect(facts.mahadashaLord).toBeNull();
    expect(facts.antardashaLord).toBeNull();
    expect(facts.periodChanges).toEqual([]);
  });

  it('names the lords of the period when a timing answer is saved', () => {
    const facts = chartFacts(CHART, TIMING);
    expect(facts.mahadashaLord).toBe(TIMING.active_dasha!.mahadasha);
    expect(facts.antardashaLord).toBe(TIMING.active_dasha!.antardasha);
  });

  it('dates each period change against the lord taking over', () => {
    const facts = chartFacts(CHART, TIMING);
    expect(facts.periodChanges).toEqual([
      { level: 'pratyantardasha', date: '2027-02-11', planet: 'Mercury' },
      { level: 'antardasha', date: '2027-10-10', planet: 'Mars' },
      { level: 'mahadasha', date: '2034-04-07', planet: 'Mercury' },
    ]);
  });

  it("carries the server's band for every sign, and no band of its own", () => {
    const facts = chartFacts(CHART, TIMING);
    expect(Object.keys(facts.bandOfSign)).toHaveLength(12);
    expect(facts.bandOfSign.Aries).toBe(CHART.ashtakavarga.sav_potency.Aries);
    expect(facts.bindusBySign.Aries).toBe(CHART.ashtakavarga.sarvashtakavarga.Aries);
  });

  it('survives a chart saved before the server banded every sign', () => {
    // An install that predates this field has such a chart in its store, and it
    // is rendered before any refresh reaches a server - offline, that is all
    // there is. A missing band must make the rules quieter, never throw.
    const old = {
      ...CHART,
      ashtakavarga: { ...CHART.ashtakavarga, sav_potency: undefined },
    } as unknown as NatalChartResult;
    const facts = chartFacts(old, TIMING);
    expect(facts.bandOfSign).toEqual({});
    expect(signBand(1).filter((rule) => rule.applies(facts))).toEqual([]);
  });
});
