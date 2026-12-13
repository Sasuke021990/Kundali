import { screen, within } from '@testing-library/react-native';
import React from 'react';

import timingFixture from '../../api/__fixtures__/timing.json';
import type { TimingResult } from '../../api/client';
import { copy, fill } from '../../copy';
import { AREA_LINE } from '../../copy/areas';
import type { Profile } from '../../store/store';
import { ReadingScreen } from '../ReadingScreen';
import { CHART, freshStore, HUBLI_PLACE, renderScreen, screenApi, VERSIONS } from './harness';

const TIMING = timingFixture.body.result as unknown as TimingResult;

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

async function openReading({ profile = true } = {}) {
  if (profile) {
    await store.saveProfile(ASHA, CHART, VERSIONS);
    await store.putResult('timing:asha:2026-12-07', TIMING, VERSIONS, 'asha');
  }
  await renderScreen(
    <ReadingScreen onAdd={jest.fn()} />,
    screenApi([{ ok: false, failure: { kind: 'offline' } }]),
    store,
  );
}

it('reads the five areas without going through a chart', async () => {
  await openReading();
  const areas = within(await screen.findByTestId('areas'));
  expect(areas.getAllByTestId(/^area-[a-z]+$/)).toHaveLength(5);
  expect(areas.getByText(AREA_LINE.money.favourable)).toBeTruthy();
  expect(areas.getByText(fill(copy.areaRank, { n: 1, of: 5 }))).toBeTruthy();
});

it('shows no chart diagram of its own', async () => {
  await openReading();
  await screen.findByTestId('areas');
  expect(screen.queryByTestId('north-chart')).toBeNull();
  expect(screen.queryByTestId('south-chart')).toBeNull();
});

it('says what to do when nothing is saved yet', async () => {
  await openReading({ profile: false });
  expect(await screen.findByText(copy.chartNone)).toBeTruthy();
  expect(screen.getByRole('button', { name: copy.profileAdd })).toBeTruthy();
});

it('lets the reader change whose reading this is', async () => {
  await openReading();
  await screen.findByTestId('areas');
  expect(screen.getByText(ASHA.name)).toBeTruthy();
});
