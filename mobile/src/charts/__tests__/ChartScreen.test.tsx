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
import { palette, radius } from '../../theme/tokens';

const TIMING = timingFixture.body.result as unknown as TimingResult;

let store: Store & { close(): void };

const ASHA: Profile = {
  id: 'asha',
  name: 'Asha',
  dob: '1990-04-02',
  tob: '06:30',
  place: HUBLI_PLACE,
  utcOffsetMinutes: null,
  sex: 'female',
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

  expect(await screen.findByLabelText('House 1, Meena, Surya')).toBeTruthy();
});

it('gives every house a tap target big enough to hit', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} size={320} />, offlineApi(), store);

  const tap = await screen.findByLabelText('House 1, Meena, Surya');
  const style = StyleSheet.flatten(tap.props.style);
  expect(style.width).toBeGreaterThanOrEqual(44);
  expect(style.height).toBeGreaterThanOrEqual(44);
});

it('names the house, its sign and its grahas for a screen reader', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  expect(await screen.findByLabelText('House 11, Makara, Mangala, Shani, Rahu')).toBeTruthy();
  expect(screen.getByLabelText('House 3, Vrishabha, empty')).toBeTruthy();
});

it('lists a house in full when it is tapped', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  await fireEvent.press(await screen.findByLabelText('House 11, Makara, Mangala, Shani, Rahu'));

  const sheet = within(screen.getByTestId('house-sheet'));
  expect(sheet.getByText('Mangala')).toBeTruthy();
  expect(sheet.getByText('Shani')).toBeTruthy();
  expect(sheet.getByText('Rahu')).toBeTruthy();
});

it('remembers the chart style the reader chose', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Meena, Surya');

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

it('says nothing about the exact birth time when the birth chart does not depend on it', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Meena, Surya');

  // The fixture lagna sits mid-sign. Its navamsha edge is close, but the
  // navamsha is no longer shown, so neither is the note that belonged to it.
  expect(screen.queryByText(copy.timeNote)).toBeNull();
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

  await screen.findByLabelText('House 1, Meena, Surya');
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
  expect(screen.getByLabelText('House 1, Meena, Surya')).toBeTruthy();
});

it('asks the reader to update, and still shows the chart it has', async () => {
  await withProfile();
  await store.setMeta('versions', JSON.stringify({ ...VERSIONS, api: '2' }));
  const api = screenApi([
    { ok: false, failure: { kind: 'api', status: 426, code: 'UPDATE_REQUIRED', details: {} } },
  ]);
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, api, store);

  expect(await screen.findByText(copy.updateRequired)).toBeTruthy();
  expect(screen.getByLabelText('House 1, Meena, Surya')).toBeTruthy();
});

it('leaves a chart alone when it was worked out under the versions in use', async () => {
  await withProfile();
  await store.setMeta('versions', JSON.stringify(VERSIONS));
  const api = screenApi();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, api, store);

  await screen.findByLabelText('House 1, Meena, Surya');
  expect(api.chartCalls).toHaveLength(0);
});

it('explains the short names used in the chart', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Meena, Surya');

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

it('draws a chart that carries no ashtakavarga of its own', async () => {
  // A chart saved by an older build. The table used to render only when its
  // sub-tab was chosen, so this payload never reached it; flattened, it does.
  const bare = { ...CHART, ashtakavarga: undefined } as unknown as typeof CHART;
  await store.saveProfile(ASHA, bare, VERSIONS);
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  expect(await screen.findByTestId('north-chart')).toBeTruthy();
  expect(screen.queryByTestId('chart-strengths')).toBeNull();
});

it('puts the house sheet with the diagram it was tapped on', async () => {
  // The sheet is an inline card, not a modal, and the screen does not scroll
  // to it: rendered last it would appear below Strengths and Right now, so a
  // tap at the top would move nothing.
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  await fireEvent.press(await screen.findByLabelText('House 1, Meena, Surya'));

  const order = screen
    .getAllByTestId(/^(north-chart|house-sheet|chart-strengths|chart-right-now)$/)
    .map((node) => String(node.props.testID));
  expect(order.indexOf('house-sheet')).toBe(order.indexOf('north-chart') + 1);
});

it('shows four cards, in the order a reader new to astrology looks for them', async () => {
  await withProfile();
  await store.putResult('timing:asha:2026-12-07', TIMING, VERSIONS, 'asha');
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByTestId('now-Jupiter');

  // The picture leads: it is what a reader opens the Chart tab to see.
  const names: string[] = [
    copy.chartPictureName,
    copy.chartBirthName,
    copy.chartStrengthsName,
    copy.chartRightNowName,
  ];
  const headings = screen
    .getAllByRole('header')
    .map((node) => String(node.props.children))
    .filter((text) => names.includes(text));
  expect(headings).toEqual(names);
});

it('keeps the detailed sections off the screen', async () => {
  await withProfile();
  await store.putResult('timing:asha:2026-12-07', TIMING, VERSIONS, 'asha');
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByTestId('now-Jupiter');

  for (const id of [
    'planet-table',
    'north-navamsha',
    'navamsha-details',
    'planets-now',
    'ashtakavarga',
    'how-worked-out',
  ]) {
    expect([id, screen.queryByTestId(id)]).toEqual([id, null]);
  }
  for (const name of [copy.chartTabNavamsha, copy.chartTabAshtakavarga, copy.chartHowName]) {
    expect(screen.queryByRole('header', { name })).toBeNull();
  }
  // And the five life areas have their own tab.
  expect(screen.queryByTestId('areas')).toBeNull();
});

it('sets the chart in a white card with rounded corners', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  const card = StyleSheet.flatten((await screen.findByTestId('chart-diagram-card')).props.style);
  expect(card.backgroundColor).toBe(palette.background);
  expect(card.borderRadius).toBe(radius.md);
  expect(within(screen.getByTestId('chart-diagram-card')).getByTestId('north-chart')).toBeTruthy();
});
