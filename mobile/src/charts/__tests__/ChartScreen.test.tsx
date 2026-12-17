import { act, fireEvent, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import timingFixture from '../../api/__fixtures__/timing.json';
import type { TimingResult } from '../../api/client';
import { copy, fill, POTENCY_LABEL } from '../../copy';
import { dateInZone, describeDob } from '../../domain/time';
import { VALUE_UNKNOWN } from '../../copy/values';
import { SIGN_NAMES } from '../model';
import { ChartScreen } from '../../screens/ChartScreen';
import type { Profile, Store } from '../../store/store';
import {
  CHART,
  freshStore,
  HUBLI_PLACE,
  renderScreen,
  screenApi,
  VERSIONS,
} from '../../screens/__tests__/harness';

const TIMING = timingFixture.body.result as unknown as TimingResult;

let store: Store & { close(): void };

const ASHA: Profile = {
  id: 'asha',
  name: 'Asha',
  dob: '1990-04-02',
  tob: '06:30',
  place: HUBLI_PLACE,
  utcOffsetMinutes: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

/** An api that cannot reach the server, to prove the saved chart is enough. */
function offlineApi() {
  const api = screenApi([{ ok: false, failure: { kind: 'offline' } }]);
  return api;
}

beforeEach(async () => {
  store = await freshStore();
});

afterEach(() => {
  store.close();
});

async function withProfile() {
  await store.saveProfile(ASHA, CHART, VERSIONS);
}

it('asks for a profile before it can draw anything', async () => {
  const onAdd = jest.fn();
  await renderScreen(<ChartScreen onAdd={onAdd} />, screenApi(), store);

  await fireEvent.press(screen.getByRole('button', { name: copy.profileAdd }));

  expect(onAdd).toHaveBeenCalled();
});

it('draws the saved chart even when the server cannot be reached', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  expect(await screen.findByLabelText('House 1, Pisces, Surya')).toBeTruthy();
});

it('gives every house a tap target big enough to hit', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} size={320} />, offlineApi(), store);

  const tap = await screen.findByLabelText('House 1, Pisces, Surya');
  const style = StyleSheet.flatten(tap.props.style);
  expect(style.width).toBeGreaterThanOrEqual(44);
  expect(style.height).toBeGreaterThanOrEqual(44);
});

it('names the house, its sign and its grahas for a screen reader', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  expect(await screen.findByLabelText('House 11, Capricorn, Mangala, Shani, Rahu')).toBeTruthy();
  expect(screen.getByLabelText('House 3, Taurus, empty')).toBeTruthy();
});

it('lists a house in full when it is tapped', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  await fireEvent.press(await screen.findByLabelText('House 11, Capricorn, Mangala, Shani, Rahu'));

  const sheet = within(screen.getByTestId('house-sheet'));
  expect(sheet.getByText('Mangala')).toBeTruthy();
  expect(sheet.getByText('Shani')).toBeTruthy();
  expect(sheet.getByText('Rahu')).toBeTruthy();
});

it('remembers the chart style the reader chose', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Surya');

  expect(screen.getByTestId('north-chart')).toBeTruthy();

  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.chartSouth }));
  });

  expect(screen.getByTestId('south-chart')).toBeTruthy();
  expect(screen.queryByTestId('north-chart')).toBeNull();
  expect(await store.getMeta('chart_style')).toBe('south');
});

it('opens in the style that was saved last time', async () => {
  await withProfile();
  await store.setMeta('chart_style', 'south');

  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  expect(await screen.findByTestId('south-chart')).toBeTruthy();
});

it('lists all nine planets with where they stand', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Surya');

  const table = within(screen.getByTestId('planet-table'));
  for (const name of [
    'Surya',
    'Chandra',
    'Mangala',
    'Budha',
    'Guru',
    'Shukra',
    'Shani',
    'Rahu',
    'Ketu',
  ]) {
    expect(table.getByText(name)).toBeTruthy();
  }
  // Sign, degree and house now read as one line: "Pisces 18.31°, house 1".
  expect(table.getByText('Pisces 18.31°, house 1')).toBeTruthy();
  expect(table.getByText('Revati, pada 1')).toBeTruthy();
});

it('says in words which planets are backwards or burnt by the Sun', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Surya');

  const table = within(screen.getByTestId('planet-table'));
  expect(table.getAllByText(copy.chartRetrograde)).toHaveLength(2);
  expect(table.getAllByText(copy.chartCombust)).toHaveLength(1);
});

it('draws the navamsha below the birth chart, not instead of it', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Surya');

  // Navamsha lagna is Sagittarius, with the Moon in Capricorn in house 2.
  expect(screen.getByLabelText('House 1, Sagittarius, Surya, Guru, Ketu')).toBeTruthy();
  expect(screen.getByLabelText('House 2, Capricorn, Chandra, Shani')).toBeTruthy();
  expect(screen.getByTestId('north-chart')).toBeTruthy();
  expect(screen.getByTestId('ashtakavarga')).toBeTruthy();
});

it('shows the ashtakavarga totals, the benchmark and a row per planet', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Surya');

  const table = within(screen.getByTestId('ashtakavarga'));
  expect(table.getAllByTestId(/^sarva-/)).toHaveLength(12);
  expect(table.getByTestId('sarva-Aries')).toHaveTextContent(/Aries\s*35/);
  expect(table.getByText('337')).toBeTruthy();
  // A sign can total 28 too, so the benchmark is read from its own row.
  expect(table.getByTestId('benchmark')).toHaveTextContent(`${copy.chartBenchmark}28`);
  expect(table.getAllByTestId(/^bhinna-/)).toHaveLength(7);
});

it('mentions the exact birth time only beside the chart it changes', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Surya');

  // The fixture lagna sits mid-sign but close to a navamsha edge, so the note
  // belongs to the navamsha and to nothing else. One note at the top of a
  // screen showing both diagrams would not say which of them it was about.
  expect(screen.getAllByText(copy.timeNote)).toHaveLength(1);
});

it('works a stale chart out again and says when it moved', async () => {
  await withProfile();
  await store.setMeta('versions', JSON.stringify({ ...VERSIONS, engine: '2.0.0' }));
  const moved = {
    ...CHART,
    planets: { ...CHART.planets, Moon: { ...CHART.planets.Moon, sign: 'Cancer' as const, house: 5 } },
  };
  const api = screenApi([{ ok: true, data: moved, versions: VERSIONS }]);
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, api, store);

  expect(await screen.findByText(copy.chartChanged)).toBeTruthy();
  expect(api.chartCalls).toHaveLength(1);
});

it('says nothing when the new chart agrees with the old one', async () => {
  await withProfile();
  await store.setMeta('versions', JSON.stringify({ ...VERSIONS, engine: '2.0.0' }));
  const api = screenApi([{ ok: true, data: CHART, versions: VERSIONS }]);
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, api, store);

  await screen.findByLabelText('House 1, Pisces, Surya');
  expect(api.chartCalls).toHaveLength(1);
  expect(screen.queryByText(copy.chartChanged)).toBeNull();
});

it('keeps the old chart and dates it when the refresh cannot be done', async () => {
  await withProfile();
  await store.setMeta('versions', JSON.stringify({ ...VERSIONS, engine: '2.0.0' }));
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  const saved = await store.getChart('asha');
  const when = describeDob(dateInZone(saved!.savedAt, HUBLI_PLACE.timezone));
  expect(await screen.findByText(fill(copy.chartCalculatedOn, { date: when }))).toBeTruthy();
  expect(screen.getByLabelText('House 1, Pisces, Surya')).toBeTruthy();
});

it('asks the reader to update, and still shows the chart it has', async () => {
  await withProfile();
  await store.setMeta('versions', JSON.stringify({ ...VERSIONS, api: '2' }));
  const api = screenApi([
    { ok: false, failure: { kind: 'api', status: 426, code: 'UPDATE_REQUIRED', details: {} } },
  ]);
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, api, store);

  expect(await screen.findByText(copy.updateRequired)).toBeTruthy();
  expect(screen.getByLabelText('House 1, Pisces, Surya')).toBeTruthy();
});

it('leaves a chart alone when it was worked out under the versions in use', async () => {
  await withProfile();
  await store.setMeta('versions', JSON.stringify(VERSIONS));
  const api = screenApi();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, api, store);

  await screen.findByLabelText('House 1, Pisces, Surya');
  expect(api.chartCalls).toHaveLength(0);
});

it('explains the short names used in the chart', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Surya');

  const key = within(screen.getByTestId('abbreviation-key'));
  expect(key.getByText('Su Surya')).toBeTruthy();
  expect(key.getByText('Ke Ketu')).toBeTruthy();
});

it('dates a kept chart by the calendar the reader is on', async () => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'queueMicrotask', 'nextTick'] });
  // 02:00 on 8 December in India is still 7 December in UTC.
  jest.setSystemTime(new Date('2026-12-08T02:00:00+05:30'));
  try {
    await withProfile();
    await store.setMeta('versions', JSON.stringify({ ...VERSIONS, engine: '2.0.0' }));
    await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

    expect(
      await screen.findByText(fill(copy.chartCalculatedOn, { date: describeDob('2026-12-08') })),
    ).toBeTruthy();
  } finally {
    jest.useRealTimers();
  }
});

async function openAshtakavarga() {
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByTestId('north-chart');
  return within(screen.getByTestId('ashtakavarga'));
}

describe('ashtakavarga in plain words', () => {
  it('still draws the table for a chart saved before the bands existed', async () => {
    // An install that predates this field has such a chart in its store, and
    // offline there is nothing else to draw. The table must say it has no word
    // for the sign, not take the screen down.
    const old = {
      ...CHART,
      ashtakavarga: { ...CHART.ashtakavarga, sav_potency: undefined },
    } as unknown as typeof CHART;
    await store.saveProfile(ASHA, old, VERSIONS);
    const table = await openAshtakavarga();
    expect(table.getAllByText(VALUE_UNKNOWN)).toHaveLength(SIGN_NAMES.length);
  });


  it('bands every sign with the word the server gave it', async () => {
    await withProfile();
    const table = await openAshtakavarga();

    // Every sign is judged now, by the chart's own sav_potency - no transit needed.
    for (const sign of SIGN_NAMES) {
      const band = CHART.ashtakavarga.sav_potency[sign];
      expect(table.getByTestId(`sarva-${sign}`)).toHaveTextContent(
        new RegExp(POTENCY_LABEL[band]),
      );
    }
  });

  it('never lends one sign the word that belongs to another', async () => {
    await withProfile();
    const table = await openAshtakavarga();
    // Aries is VERY_HIGH and Taurus WEAK in the fixture; neither row borrows from the other.
    expect(table.getByTestId('sarva-Aries')).not.toHaveTextContent(
      new RegExp(POTENCY_LABEL.WEAK),
    );
    expect(table.getByTestId('sarva-Taurus')).not.toHaveTextContent(
      new RegExp(POTENCY_LABEL.VERY_HIGH),
    );
  });

  it('names the four planets it actually covers', async () => {
    await withProfile();
    await store.putResult('timing:asha:2026-12-07', TIMING, VERSIONS, 'asha');
    const table = await openAshtakavarga();

    const transits = within(table.getByTestId('sav-transits'));
    for (const planet of ['Jupiter', 'Saturn', 'Rahu', 'Ketu']) {
      expect(transits.getByTestId(`sav-transit-${planet}`)).toBeTruthy();
    }
    // Keyed by the server's name, shown by the app's.
    expect(transits.getByText(/Guru, Shani, Rahu and Ketu/)).toBeTruthy();
    expect(table.getByText('Shukra')).toBeTruthy();
    // Not "the major planets": the server covers these four and no others.
    expect(transits.queryByTestId('sav-transit-Mars')).toBeNull();
  });

  it('shows a planet’s own points only where it has them', async () => {
    await withProfile();
    await store.putResult('timing:asha:2026-12-07', TIMING, VERSIONS, 'asha');
    const table = await openAshtakavarga();

    const transits = within(table.getByTestId('sav-transits'));
    // Taken from the template, so it stays in step if the wording changes.
    const ownPoints = new RegExp(copy.chartOwnBindus.split('{')[0].trim());
    expect(transits.getByTestId('sav-transit-Jupiter')).toHaveTextContent(ownPoints);
    // The nodes own no sign, so they contribute no table of their own.
    expect(transits.getByTestId('sav-transit-Rahu')).not.toHaveTextContent(ownPoints);
  });

  it('with no cached timing the transit section is absent', async () => {
    await withProfile();
    const table = await openAshtakavarga();

    expect(table.queryByTestId('sav-transits')).toBeNull();
    expect(table.getAllByTestId(/^sarva-/)).toHaveLength(12);
  });
});

describe('how old the crossing section is allowed to be', () => {
  it('says the day the crossing planets were worked out', async () => {
    await withProfile();
    await store.putResult('timing:asha:2026-12-07', TIMING, VERSIONS, 'asha');
    const table = await openAshtakavarga();

    const transits = within(table.getByTestId('sav-transits'));
    expect(transits.getByText(/2026|December/)).toBeTruthy();
  });
});

it('shows the chart, its navamsha and the ashtakavarga in one scroll', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  expect(await screen.findByTestId('north-chart')).toBeTruthy();
  expect(screen.getByTestId('north-navamsha')).toBeTruthy();
  expect(screen.getByTestId('ashtakavarga')).toBeTruthy();
  expect(screen.getByTestId('planet-table')).toBeTruthy();
});

it('offers no sub-tabs to navigate between them', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByTestId('north-chart');

  for (const label of [copy.chartTabNavamsha, copy.chartTabAshtakavarga]) {
    // They are section headings now, not somewhere to navigate to.
    expect(screen.queryByRole('button', { name: label })).toBeNull();
    expect(screen.getByRole('header', { name: label })).toBeTruthy();
  }
  // And the five life areas have left this tab for their own.
  expect(screen.queryByTestId('areas')).toBeNull();
});

it('draws a chart that carries no ashtakavarga of its own', async () => {
  // A chart saved by an older build. The table used to render only when its
  // sub-tab was chosen, so this payload never reached it; flattened, it does.
  const bare = { ...CHART, ashtakavarga: undefined } as unknown as typeof CHART;
  await store.saveProfile(ASHA, bare, VERSIONS);
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  expect(await screen.findByTestId('north-chart')).toBeTruthy();
  expect(screen.queryByTestId('ashtakavarga')).toBeNull();
});

it('opens the navamsha house that was tapped, not the birth chart’s', async () => {
  // Both diagrams report house numbers and both are on screen, so a bare
  // number loses which chart it came from. Navamsha house 1 is Sagittarius
  // with Sun, Jupiter and Ketu; the birth chart's is Pisces with the Sun.
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  await fireEvent.press(
    await screen.findByLabelText('House 1, Sagittarius, Surya, Guru, Ketu'),
  );

  const sheet = within(screen.getByTestId('house-sheet'));
  expect(sheet.getByText('Sagittarius')).toBeTruthy();
  expect(sheet.getByText('Guru')).toBeTruthy();
  expect(sheet.queryByText('Pisces')).toBeNull();
});

it('names the chart a house came from, both being on screen', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  await fireEvent.press(
    await screen.findByLabelText('House 1, Sagittarius, Surya, Guru, Ketu'),
  );

  expect(within(screen.getByTestId('house-sheet')).getByText(copy.chartTabNavamsha)).toBeTruthy();
});

it('puts the house sheet with the diagram it was tapped on', async () => {
  // The sheet is an inline card, not a modal, and the screen does not scroll
  // to it: rendered last it would appear below the planet table, the
  // navamsha and the ashtakavarga, so a tap at the top moves nothing.
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  await fireEvent.press(await screen.findByLabelText('House 1, Pisces, Surya'));

  const order = screen
    .getAllByTestId(/^(north-chart|house-sheet|planet-table|north-navamsha|ashtakavarga)$/)
    .map((node) => String(node.props.testID));
  expect(order.indexOf('house-sheet')).toBe(order.indexOf('north-chart') + 1);
});

it('shows every detail section, in the order a reader looks for them', async () => {
  await store.saveProfile(ASHA, CHART, VERSIONS);
  await store.putResult('timing:asha:2026-12-07', TIMING, VERSIONS, 'asha');
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByTestId('planets-now');
  const sections: string[] = [
    copy.chartFactsName,
    copy.chartTabNavamsha,
    copy.chartNowName,
    copy.chartTabAshtakavarga,
    copy.chartHowName,
  ];
  const headings = screen
    .getAllByRole('header')
    .map((node) => String(node.props.children))
    .filter((text) => sections.includes(text));
  expect(headings).toEqual(sections);
  for (const id of ['key-facts', 'planet-table', 'navamsha-details', 'ashtakavarga', 'how-worked-out']) {
    expect(screen.getByTestId(id)).toBeTruthy();
  }
});
