import { fireEvent, screen, within } from '@testing-library/react-native';
import React from 'react';

import timingFixture from '../../api/__fixtures__/timing.json';
import type { TimingResult } from '../../api/client';
import { copy, fill } from '../../copy';
import { ReadingScreen } from '../ReadingScreen';
import type { Profile } from '../../store/store';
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

async function openAreas(withTiming = true) {
  await store.saveProfile(ASHA, CHART, VERSIONS);
  if (withTiming) await store.putResult('timing:asha:2026-12-07', TIMING, VERSIONS, 'asha');
  await renderScreen(
    <ReadingScreen onAdd={jest.fn()} />,
    screenApi([{ ok: false, failure: { kind: 'offline' } }]),
    store,
  );
  return within(await screen.findByTestId('areas'));
}

it('ranks five cards and says where each one stands', async () => {
  const areas = await openAreas();
  const cards = areas.getAllByTestId(/^area-[a-z]+$/);
  expect(cards).toHaveLength(5);
  expect(within(cards[0]).getByText(fill(copy.areaRank, { n: 1, of: 5 }))).toBeTruthy();
  expect(within(cards[4]).getByText(fill(copy.areaRank, { n: 5, of: 5 }))).toBeTruthy();
});

it('reads the real chart into bands a reader can act on', async () => {
  const areas = await openAreas();
  // Money fires 17 for and 5 against in this chart; self 4 and none against.
  expect(within(areas.getByTestId('area-money')).getByText(copy.areaFavourable)).toBeTruthy();
  expect(within(areas.getByTestId('area-self')).getByText(copy.areaStrong)).toBeTruthy();
  expect(within(areas.getByTestId('area-career')).getByText(copy.areaStrain)).toBeTruthy();
});

it('opens the rules behind an area, each a whole sentence', async () => {
  const areas = await openAreas();
  const card = within(areas.getByTestId('area-self'));
  await fireEvent.press(card.getByTestId('area-self-why-control'));
  const evidence = within(areas.getByTestId('area-self-why'));
  for (const node of evidence.getAllByText(/\w/)) {
    expect(typeof node.props.children === 'string' ? node.props.children : '').not.toContain('{');
  }
});

it('dates the period changes with no forecast cached, and no transits', async () => {
  const areas = await openAreas();
  // The forecast call fails offline, so nothing arrives by transit. The period
  // changes still have dates: they come from the timing answer's next lords,
  // which is what that contract change was for - a date past the 90-day span.
  const marked = areas.getAllByTestId(/^area-[a-z]+-coming$/);
  expect(marked.length).toBeGreaterThan(0);
  for (const node of marked) {
    expect(node).not.toHaveTextContent(/moves into/);
    expect(node).toHaveTextContent(/comes under/);
  }
});

it('shows no coming marker at all for an area no change touches', async () => {
  const areas = await openAreas();
  // Mercury takes over and rules houses 4 and 7 here, so home and partnership
  // carry a date; the Moon's house 5 belongs to no area this phase reads.
  expect(areas.queryByTestId('area-self-coming')).toBeNull();
});

it('still bands the areas when no timing is saved, minus the period rules', async () => {
  const areas = await openAreas(false);
  expect(areas.getAllByTestId(/^area-[a-z]+$/)).toHaveLength(5);
  expect(areas.queryByTestId(/^area-[a-z]+-live$/)).toBeNull();
});

it('marks the areas the current period lord is tied to', async () => {
  const areas = await openAreas();
  // Saturn runs the mahadasha and rules houses 11 and 12 in this chart.
  expect(within(areas.getByTestId('area-money')).getByTestId('area-money-live')).toHaveTextContent(
    fill(copy.areaLiveNow, { planet: 'Shani' }),
  );
});

it('opens with a summary of the whole reading, above the five cards', async () => {
  const areas = await openAreas();
  const summary = areas.getByTestId('reading-summary');
  expect(within(summary).getByRole('header', { name: copy.readingSummaryName })).toBeTruthy();
  expect(copy.readingSummaryName).toBe('Summary');
  expect(copy.readingTitle).toBe('Life');
  expect(summary).toHaveTextContent(/clearest about self and vitality\./);
  expect(summary).toHaveTextContent(/asks for effort in career and standing\./);
  expect(summary).toHaveTextContent(/main period, run by Shani, works through money and income\./);
  const blocks = areas.getAllByTestId(/^(reading-summary|area-[a-z]+)$/);
  expect(blocks[0].props.testID).toBe('reading-summary');
});

it('says once, in the summary, that the rules are counted and not weighed', async () => {
  // The honesty of the whole approach rests on this line: equal weighting is
  // shipped visibly rather than hidden in a priority table. Once is enough.
  const areas = await openAreas();
  expect(areas.getAllByText(copy.areaWeighting)).toHaveLength(1);
  expect(within(areas.getByTestId('reading-summary')).getByText(copy.areaWeighting)).toBeTruthy();
});
