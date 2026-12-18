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

it('ranks six cards, best first, without printing the rank', async () => {
  const areas = await openAreas();
  const cards = areas.getAllByTestId(/^area-[a-z]+$/);
  expect(cards.map((card) => card.props.testID)).toEqual([
    'area-health',
    'area-self',
    'area-money',
    'area-home',
    'area-partnership',
    'area-career',
  ]);
  expect(areas.queryByText(/\d of \d/)).toBeNull();
  expect(areas.queryByText(/Based on/)).toBeNull();
});

it('reads the real chart into bands a reader can act on', async () => {
  const areas = await openAreas();
  // Money fires 15 for and 4 against in this chart; self and health 2 each and
  // none against, now that the sixth house's rules count for Health alone.
  expect(within(areas.getByTestId('area-money')).getByText(copy.areaFavourable)).toBeTruthy();
  expect(within(areas.getByTestId('area-self')).getByText(copy.areaFavourable)).toBeTruthy();
  expect(within(areas.getByTestId('area-health')).getByText(copy.areaFavourable)).toBeTruthy();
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
  expect(areas.getAllByTestId(/^area-[a-z]+$/)).toHaveLength(6);
  expect(areas.queryByTestId(/^area-[a-z]+-live$/)).toBeNull();
});

it('marks the areas the current period lord is tied to', async () => {
  const areas = await openAreas();
  // Saturn runs the mahadasha and rules houses 11 and 12 in this chart.
  expect(within(areas.getByTestId('area-money')).getByTestId('area-money-live')).toHaveTextContent(
    'Active now: Shani’s period, until 7 April 2034, works through this area.',
  );
  expect(within(areas.getByTestId('area-home')).getByTestId('area-home-live')).toHaveTextContent(
    'Active now: Chandra’s sub-period, until 10 October 2027, works through this area.',
  );
});

it('shows what is coming only for an area nothing makes active now', async () => {
  const areas = await openAreas();
  expect(areas.queryByTestId('area-money-coming')).toBeNull();
  expect(areas.queryByTestId('area-home-coming')).toBeNull();
  expect(areas.getByTestId('area-partnership-coming')).toHaveTextContent(
    'Coming: from 11 February 2027, this area comes under Budha’s short sub-period.',
  );
});

it('opens with a summary of the whole reading, above the six cards', async () => {
  const areas = await openAreas();
  const summary = areas.getByTestId('reading-summary');
  expect(within(summary).getByRole('header', { name: copy.readingSummaryName })).toBeTruthy();
  expect(copy.readingSummaryName).toBe('Summary');
  expect(copy.readingTitle).toBe('Life');
  const line = (key: string) => within(within(summary).getByTestId(`summary-${key}`));
  expect(within(summary).queryByTestId('summary-strong')).toBeNull();
  expect(
    line('favourable').getByText('health and routine, self and vitality, money and income'),
  ).toBeTruthy();
  expect(line('divided').getByText('home and family, partnership')).toBeTruthy();
  expect(line('strain').getByText('career and standing')).toBeTruthy();
  expect(line('live').getByText('Active now:')).toBeTruthy();
  expect(
    line('live').getByText(
      'Shani’s period works through money and income, and Chandra’s sub-period through home and family.',
    ),
  ).toBeTruthy();
  const blocks = areas.getAllByTestId(/^(reading-summary|area-[a-z]+)$/);
  expect(blocks[0].props.testID).toBe('reading-summary');
});

it('says that the rules are counted and not weighed, behind Why this', async () => {
  // The honesty of the approach rests on this line: equal weighting is shipped
  // visibly rather than hidden in a priority table. It is a note on method, so
  // it sits with the rules, where a reader asking why will find it.
  const areas = await openAreas();
  expect(areas.queryByText(copy.areaWeighting)).toBeNull();
  await fireEvent.press(areas.getByTestId('area-money-why-control'));
  expect(within(areas.getByTestId('area-money-why')).getByText(copy.areaWeighting)).toBeTruthy();
});

it('says "your" nowhere outside Why this', async () => {
  const areas = await openAreas();
  expect(areas.queryByText(/\byour\b/i)).toBeNull();
});
