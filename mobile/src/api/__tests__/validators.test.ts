import {
  Compatibility,
  Dasha,
  ErrorBody,
  Forecast,
  Install,
  NatalChart,
  Panchanga,
  Resolve,
  Search,
  StateList,
  Timing,
  type Validate,
} from '../generated/validators';

import chart from '../__fixtures__/chart.json';
import chartPartner from '../__fixtures__/chart-partner.json';
import compatibility from '../__fixtures__/compatibility.json';
import dasha from '../__fixtures__/dasha.json';
import errorAmbiguous from '../__fixtures__/error-ambiguous.json';
import forecast from '../__fixtures__/forecast.json';
import errorInvalidChart from '../__fixtures__/error-invalid-chart.json';
import errorUnauthorized from '../__fixtures__/error-unauthorized.json';
import install from '../__fixtures__/install.json';
import panchangaDay from '../__fixtures__/panchanga-day.json';
import panchangaNoSunrise from '../__fixtures__/panchanga-no-sunrise.json';
import panchangaNow from '../__fixtures__/panchanga-now.json';
import resolve from '../__fixtures__/resolve.json';
import search from '../__fixtures__/search.json';
import states from '../__fixtures__/states.json';
import timing from '../__fixtures__/timing.json';

// Every fixture was recorded from the real server by scripts/export_app_fixtures.py.
const SUCCESSES: [string, Validate, { body: unknown }][] = [
  ['install', Install, install],
  ['states', StateList, states],
  ['search', Search, search],
  ['resolve', Resolve, resolve],
  ['chart', NatalChart, chart],
  ['timing', Timing, timing],
  ['forecast', Forecast, forecast],
  ['dasha', Dasha, dasha],
  ['chart-partner', NatalChart, chartPartner],
  ['compatibility', Compatibility, compatibility],
  ['panchanga-day', Panchanga, panchangaDay],
  ['panchanga-now', Panchanga, panchangaNow],
  ['panchanga-no-sunrise', Panchanga, panchangaNoSunrise],
];

const FAILURES: [string, { body: unknown }][] = [
  ['error-ambiguous', errorAmbiguous],
  ['error-invalid-chart', errorInvalidChart],
  ['error-unauthorized', errorUnauthorized],
];

it.each(SUCCESSES)('%s passes its validator', (_name, validate, fixture) => {
  expect(validate(fixture.body)).toBe(true);
});

it.each(FAILURES)('%s is a well-formed error', (_name, fixture) => {
  expect(ErrorBody(fixture.body)).toBe(true);
});

// A later server release must not break apps already on phones.
it('accepts fields a newer server added', () => {
  const body = structuredClone(chart.body) as Record<string, any>;
  body.result.added_later = { x: 1 };
  body.result.planets.Sun.added_later = true;
  expect(NatalChart(body)).toBe(true);
});

it('rejects a missing field, a bad house entry and a web page', () => {
  const noSign = structuredClone(chart.body) as Record<string, any>;
  delete noSign.result.lagna.sign;
  const badHouse = structuredClone(chart.body) as Record<string, any>;
  badHouse.result.houses['1'] = {};
  // The web page stands for a captive portal answering 200 with HTML.
  expect([NatalChart(noSign), NatalChart(badHouse), NatalChart('<html></html>')]).toEqual([
    false,
    false,
    false,
  ]);
});

// The interpreted fields are closed in the types and open at runtime. A value
// a newer server adds should cost one missing word, not the whole response:
// `invalid-response` on screen would hide a chart that is otherwise fine.
describe('interpreted fields are open at runtime', () => {
  const timingWith = (edit: (result: Record<string, any>) => void) => {
    const body = structuredClone(timing.body) as Record<string, any>;
    edit(body.result);
    return body;
  };

  it('accepts a tara code it has never seen', () => {
    expect(Timing(timingWith((r) => (r.daily_lunar_trigger.tara_bala = 'FUTURE_CODE')))).toBe(true);
  });

  it('accepts a transit potency it has never seen', () => {
    expect(
      Timing(timingWith((r) => (r.ashtakavarga.transit_filter_status[0].transit_potency = 'SUPERB'))),
    ).toBe(true);
  });

  it('accepts a dignity it has never seen', () => {
    const body = structuredClone(chart.body) as Record<string, any>;
    body.result.planets.Sun.dignity = 'Moolatrikona';
    expect(NatalChart(body)).toBe(true);
  });

  it('still rejects a sign it has never seen', () => {
    expect(Timing(timingWith((r) => (r.transits.Sun.sign = 'Ophiuchus')))).toBe(false);
  });

  it('still rejects a planet it has never seen', () => {
    expect(Timing(timingWith((r) => (r.active_dasha.mahadasha = 'Nibiru')))).toBe(false);
  });
});

it('a forecast day carries a risk flag as a code and the planets it names', () => {
  const days = (forecast.body as { result: { timeline: Record<string, unknown>[] } }).result
    .timeline;
  const flagged = days.flatMap((day) => day.risk_flags as { code: string; planets: string[] }[]);

  // The reshaped field: the server used to send a glossed English sentence.
  expect(flagged.length).toBeGreaterThan(0);
  for (const flag of flagged) {
    expect(flag.code).toMatch(/^[A-Z_]+$/);
    expect(Array.isArray(flag.planets)).toBe(true);
  }
});

it('a forecast day carries the tara as a code, not a glossed name', () => {
  const days = (forecast.body as { result: { timeline: { tara_bala: string }[] } }).result.timeline;
  for (const day of days) {
    expect(day.tara_bala).toMatch(/^[A-Z_]+$/);
  }
});
