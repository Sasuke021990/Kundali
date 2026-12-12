import { screen } from '@testing-library/react-native';
import React from 'react';

import dashaFixture from '../../api/__fixtures__/dasha.json';
import forecastFixture from '../../api/__fixtures__/forecast.json';
import type { DashaResult, ForecastResult } from '../../api/client';
import type { ApiResult } from '../../api/failures';
import { copy } from '../../copy';
import type { Profile } from '../../store/store';
import { FutureScreen } from '../FutureScreen';
import { CHART, freshStore, HUBLI_PLACE, renderScreen, screenApi, settle, VERSIONS } from './harness';

const DASHA = dashaFixture.body.result as unknown as DashaResult;
const FORECAST = forecastFixture.body.result as unknown as ForecastResult;

const OFFLINE = { ok: false, failure: { kind: 'offline' } } as const;
const dashaOk: ApiResult<DashaResult> = { ok: true, data: DASHA, versions: VERSIONS };
const forecastOk: ApiResult<ForecastResult> = { ok: true, data: FORECAST, versions: VERSIONS };

const ASHA: Profile = {
  id: 'asha',
  name: 'Asha',
  dob: '1990-04-02',
  tob: '06:30',
  place: HUBLI_PLACE,
  utcOffsetMinutes: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

let store: Awaited<ReturnType<typeof freshStore>>;

beforeEach(async () => {
  store = await freshStore();
});

afterEach(() => {
  store.close();
});

async function openFuture(
  answers: { dasha?: ApiResult<DashaResult>; forecast?: ApiResult<ForecastResult> } = {},
) {
  await store.saveProfile(ASHA, CHART, VERSIONS);
  await renderScreen(
    <FutureScreen />,
    screenApi(
      [{ ok: false, failure: { kind: 'offline' } }],
      answers.forecast ?? forecastOk,
      answers.dasha ?? dashaOk,
    ),
    store,
  );
  await settle();
}

it('shows the three sections for a saved profile', async () => {
  await openFuture();
  for (const id of ['dasha-timeline', 'notable-dates', 'saturn-cycles']) {
    expect(screen.getByTestId(id)).toBeTruthy();
  }
});

it('names whose future this is', async () => {
  await openFuture();
  expect(screen.getByText('Asha')).toBeTruthy();
});

it('still shows the timeline when no forecast is cached', async () => {
  await openFuture({ forecast: OFFLINE });
  expect(screen.getByTestId('dasha-timeline')).toBeTruthy();
  expect(screen.getByText(copy.futureNoForecast)).toBeTruthy();
  expect(screen.queryByTestId('saturn-cycles')).toBeNull();
  expect(screen.queryByTestId('notable-dates')).toBeNull();
});

it('still shows the forecast sections when the cycle cannot be fetched', async () => {
  await openFuture({ dasha: OFFLINE });
  expect(screen.getByTestId('notable-dates')).toBeTruthy();
  expect(screen.getByTestId('saturn-cycles')).toBeTruthy();
  expect(screen.getByText(copy.futureNoCycle)).toBeTruthy();
  expect(screen.queryByTestId('dasha-timeline')).toBeNull();
});

it('says what it needs when nothing at all is cached', async () => {
  await openFuture({ dasha: OFFLINE, forecast: OFFLINE });
  expect(screen.getByText(copy.futureNoCycle)).toBeTruthy();
  expect(screen.getByText(copy.futureNoForecast)).toBeTruthy();
});

it('asks for a profile before it can show anything', async () => {
  await renderScreen(<FutureScreen />, screenApi(), store);
  await settle();
  expect(screen.getByText(copy.futureNoProfile)).toBeTruthy();
  expect(screen.queryByTestId('dasha-timeline')).toBeNull();
});

it('renders no section twice when both answers arrive', async () => {
  await openFuture();
  expect(screen.getAllByTestId('dasha-timeline')).toHaveLength(1);
  expect(screen.getAllByTestId('notable-dates')).toHaveLength(1);
});

it('says it is working, not that it has nothing, while the calls are in flight', async () => {
  await store.saveProfile(ASHA, CHART, VERSIONS);
  // Both calls hang, which is what a slow connection is. Saying "none is on
  // the phone yet" here tells the reader the wrong thing for the whole wait.
  const hanging = {
    ...screenApi([{ ok: false, failure: { kind: 'offline' } }]),
    dasha: () => new Promise<never>(() => {}),
    forecast: () => new Promise<never>(() => {}),
  };
  await renderScreen(<FutureScreen />, hanging, store);
  await settle();
  expect(screen.getByText(copy.futureLoading)).toBeTruthy();
  expect(screen.queryByText(copy.futureNoCycle)).toBeNull();
  expect(screen.queryByText(copy.futureNoForecast)).toBeNull();
});

it('stops saying it is working once both answers are in', async () => {
  await openFuture();
  expect(screen.queryByText(copy.futureLoading)).toBeNull();
});
