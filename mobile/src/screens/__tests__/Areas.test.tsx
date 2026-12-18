import { fireEvent, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import timingFixture from '../../api/__fixtures__/timing.json';
import type { TimingResult } from '../../api/client';
import { copy, fill } from '../../copy';
import { AREA_ORDER, type AreaId } from '../../domain/rules/areas';
import { tiles } from '../../theme/tokens';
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
  sex: 'female',
  createdAt: '2026-01-01T00:00:00.000Z',
};

let store: Awaited<ReturnType<typeof freshStore>>;

beforeEach(async () => {
  store = await freshStore();
});

afterEach(() => {
  store.close();
});

async function openAreas(withTiming = true, profile: Profile = ASHA) {
  await store.saveProfile(profile, CHART, VERSIONS);
  if (withTiming) await store.putResult('timing:asha:2026-12-07', TIMING, VERSIONS, 'asha');
  await renderScreen(
    <ReadingScreen onAdd={jest.fn()} />,
    screenApi([{ ok: false, failure: { kind: 'offline' } }]),
    store,
  );
  return within(await screen.findByTestId('areas'));
}

type Areas = Awaited<ReturnType<typeof openAreas>>;

/** Opens an area in place, where its tile was, and reads it there. */
async function openArea(areas: Areas, id: AreaId) {
  await fireEvent.press(areas.getByTestId(`area-tile-${id}-press`));
  return within(screen.getByTestId(`area-${id}`));
}

/** Taps an open area's top row, which folds it back into its tile. */
async function closeArea(id: AreaId) {
  await fireEvent.press(screen.getByTestId(`area-${id}-top`));
}

/** The six places in the list, tile or open area, in order. */
const SPOTS = /^area-(tile-)?(health|self|money|home|partnership|career)$/;

it('ranks six tiles, best first, without printing the rank', async () => {
  const areas = await openAreas();
  const cards = areas.getAllByTestId(/^area-tile-[a-z]+$/);
  expect(cards.map((card) => card.props.testID)).toEqual([
    'area-tile-health',
    'area-tile-self',
    'area-tile-money',
    'area-tile-home',
    'area-tile-partnership',
    'area-tile-career',
  ]);
  expect(areas.queryByText(/\d of \d/)).toBeNull();
  expect(areas.queryByText(/Based on/)).toBeNull();
});

it('gives each area a tile in its own colour', async () => {
  const areas = await openAreas();
  for (const [id, tone] of [
    ['self', 'mint'],
    ['money', 'butter'],
    ['home', 'peach'],
    ['partnership', 'pink'],
    ['career', 'sky'],
    ['health', 'green'],
  ] as const) {
    const tile = areas.getByTestId(`area-tile-${id}`);
    expect(StyleSheet.flatten(tile.props.style).backgroundColor).toBe(tiles[tone].fill);
  }
});

const PERSON_AREAS = new Set<AreaId>(['self', 'career', 'health']);

/** The picture an area shows for a profile of this sex. */
function pictureFor(id: AreaId, sex: 'male' | 'female') {
  return PERSON_AREAS.has(id) ? `illustration-area-${id}-${sex}` : `illustration-area-${id}`;
}

it('leads each of the six tiles with its own picture', async () => {
  const areas = await openAreas();
  for (const id of AREA_ORDER) {
    expect(
      within(areas.getByTestId(`area-tile-${id}`)).getByTestId(pictureFor(id, 'female'), {
        includeHiddenElements: true,
      }),
    ).toBeTruthy();
  }
  expect(
    within(areas.getByTestId('area-tile-health')).queryByTestId('area-tile-health-icon', {
      includeHiddenElements: true,
    }),
  ).toBeNull();
});

it('marks on its tile an area the running period works through', async () => {
  const areas = await openAreas();
  expect(within(areas.getByTestId('area-tile-money')).getByText(copy.areaActivePill)).toBeTruthy();
  expect(within(areas.getByTestId('area-tile-home')).getByText(copy.areaActivePill)).toBeTruthy();
  expect(within(areas.getByTestId('area-tile-career')).queryByText(copy.areaActivePill)).toBeNull();
});

it('says on the tile what it holds, for a reader who cannot see it', async () => {
  const areas = await openAreas();
  expect(
    areas.getByRole('button', { name: `${copy.areaMoney}, ${copy.areaFavourable}, ${copy.areaActivePill}` }),
  ).toBeTruthy();
  expect(areas.getByRole('button', { name: `${copy.areaCareer}, ${copy.areaStrain}` })).toBeTruthy();
});

it('opens an area in place on a tap, and a tap on its top folds it back', async () => {
  const areas = await openAreas();
  expect(areas.queryByTestId('area-money')).toBeNull();
  const money = await openArea(areas, 'money');
  expect(money.getByText(fill('{x}', { x: 'Most of what the chart says about money is good, and a few things point the other way.' }))).toBeTruthy();
  expect(money.getByTestId('illustration-area-money', { includeHiddenElements: true })).toBeTruthy();
  expect(screen.queryByTestId('area-sheet')).toBeNull();
  // Where its tile was: the list keeps its order.
  expect(areas.getAllByTestId(SPOTS).map((node) => node.props.testID)).toEqual([
    'area-tile-health',
    'area-tile-self',
    'area-money',
    'area-tile-home',
    'area-tile-partnership',
    'area-tile-career',
  ]);
  await closeArea('money');
  expect(areas.queryByTestId('area-money')).toBeNull();
  expect(areas.getByTestId('area-tile-money')).toBeTruthy();
});

it('opens one area at a time: opening a second folds the first back', async () => {
  const areas = await openAreas();
  await openArea(areas, 'health');
  await openArea(areas, 'self');
  expect(areas.queryByTestId('area-health')).toBeNull();
  expect(areas.getByTestId('area-tile-health')).toBeTruthy();
  expect(areas.getByTestId('area-self')).toBeTruthy();
});

it('tells a screen reader whether an area is open', async () => {
  const areas = await openAreas();
  expect(areas.getByTestId('area-tile-money-press').props.accessibilityState).toMatchObject({
    expanded: false,
  });
  await openArea(areas, 'money');
  expect(areas.getByTestId('area-money-top').props.accessibilityState).toMatchObject({
    expanded: true,
  });
});

it('reads the real chart into bands a reader can act on', async () => {
  const areas = await openAreas();
  // Money fires 15 for and 4 against in this chart; self and health 2 each and
  // none against, now that the sixth house's rules count for Health alone.
  expect(within(areas.getByTestId('area-tile-money')).getByText(copy.areaFavourable)).toBeTruthy();
  expect(within(areas.getByTestId('area-tile-self')).getByText(copy.areaFavourable)).toBeTruthy();
  expect(within(areas.getByTestId('area-tile-health')).getByText(copy.areaFavourable)).toBeTruthy();
  expect(within(areas.getByTestId('area-tile-career')).getByText(copy.areaStrain)).toBeTruthy();
});

it('opens the rules behind an area, each a whole sentence', async () => {
  const areas = await openAreas();
  const card = await openArea(areas, 'self');
  await fireEvent.press(card.getByTestId('area-self-why-control'));
  const evidence = within(screen.getByTestId('area-self-why'));
  for (const node of evidence.getAllByText(/\w/)) {
    expect(typeof node.props.children === 'string' ? node.props.children : '').not.toContain('{');
  }
});

it('dates the period changes with no forecast cached, and no transits', async () => {
  const areas = await openAreas();
  // The forecast call fails offline, so nothing arrives by transit. The period
  // changes still have dates: they come from the timing answer's next lords,
  // which is what that contract change was for - a date past the 90-day span.
  let seen = 0;
  for (const id of AREA_ORDER) {
    await openArea(areas, id);
    const marker = screen.queryByTestId(`area-${id}-coming`);
    if (marker) {
      seen += 1;
      expect(marker).not.toHaveTextContent(/moves into/);
      expect(marker).toHaveTextContent(/comes under/);
    }
    await closeArea(id);
  }
  expect(seen).toBeGreaterThan(0);
});

it('shows no coming marker at all for an area no change touches', async () => {
  const areas = await openAreas();
  // Mercury takes over and rules houses 4 and 7 here, so home and partnership
  // carry a date; the Moon's house 5 belongs to no area this phase reads.
  const self = await openArea(areas, 'self');
  expect(self.queryByTestId('area-self-coming')).toBeNull();
});

it('still bands the areas when no timing is saved, minus the period rules', async () => {
  const areas = await openAreas(false);
  expect(areas.getAllByTestId(/^area-tile-[a-z]+$/)).toHaveLength(6);
  expect(areas.queryByText(copy.areaActivePill)).toBeNull();
  // Says why nothing is active, instead of leaving the line out unexplained.
  const live = within(areas.getByTestId('summary-live'));
  expect(live.getByText('Shown once Today has worked out the day.')).toBeTruthy();
});

it('marks the areas the current period lord is tied to', async () => {
  const areas = await openAreas();
  // Saturn runs the mahadasha and rules houses 11 and 12 in this chart.
  expect((await openArea(areas, 'money')).getByTestId('area-money-live')).toHaveTextContent(
    'Active now: Shani’s period, until 7 April 2034, works through this area.',
  );
  await closeArea('money');
  expect((await openArea(areas, 'home')).getByTestId('area-home-live')).toHaveTextContent(
    'Active now: Chandra’s sub-period, until 10 October 2027, works through this area.',
  );
});

it('shows what is coming only for an area nothing makes active now', async () => {
  const areas = await openAreas();
  expect((await openArea(areas, 'money')).queryByTestId('area-money-coming')).toBeNull();
  await closeArea('money');
  expect((await openArea(areas, 'home')).queryByTestId('area-home-coming')).toBeNull();
  await closeArea('home');
  expect((await openArea(areas, 'partnership')).getByTestId('area-partnership-coming')).toHaveTextContent(
    'Coming: from 11 February 2027, this area comes under Budha’s short sub-period.',
  );
});

it('opens with a summary of the whole reading, above the six tiles', async () => {
  const areas = await openAreas();
  const summary = areas.getByTestId('reading-summary');
  expect(within(summary).getByRole('header', { name: copy.readingSummaryName })).toBeTruthy();
  expect(copy.readingSummaryName).toBe('Summary');
  expect(copy.readingTitle).toBe('Life');
  const line = (key: string) => within(within(summary).getByTestId(`summary-${key}`));
  expect(within(summary).queryByTestId('summary-strong')).toBeNull();
  // Each area on its own line, by its name: a run of names that each have an
  // "and" in them read as one long list.
  for (const name of ['Health and routine', 'Self and vitality', 'Money and income']) {
    expect(line('favourable').getByText(name)).toBeTruthy();
  }
  expect(line('divided').getByText('Home and family')).toBeTruthy();
  expect(line('divided').getByText('Partnership')).toBeTruthy();
  expect(line('strain').getByText('Career and standing')).toBeTruthy();
  expect(line('live').getByText('Active now:')).toBeTruthy();
  expect(
    line('live').getByText(
      'Shani’s period works through money and income, and Chandra’s sub-period through home and family.',
    ),
  ).toBeTruthy();
  expect(StyleSheet.flatten(summary.props.style).backgroundColor).toBe(tiles.lavender.fill);
  const blocks = areas.getAllByTestId(/^(reading-summary|area-tile-[a-z]+)$/);
  expect(blocks[0].props.testID).toBe('reading-summary');
});

it('says that the rules are counted and not weighed, behind Why this', async () => {
  // The honesty of the approach rests on this line: equal weighting is shipped
  // visibly rather than hidden in a priority table. It is a note on method, so
  // it sits with the rules, where a reader asking why will find it.
  const areas = await openAreas();
  const money = await openArea(areas, 'money');
  expect(money.queryByText(copy.areaWeighting)).toBeNull();
  await fireEvent.press(money.getByTestId('area-money-why-control'));
  expect(within(screen.getByTestId('area-money-why')).getByText(copy.areaWeighting)).toBeTruthy();
});

it('says "your" nowhere outside Why this', async () => {
  const areas = await openAreas();
  expect(areas.queryByText(/\byour\b/i)).toBeNull();
  for (const id of AREA_ORDER) {
    await openArea(areas, id);
    expect(within(screen.getByTestId(`area-${id}`)).queryByText(/\byour\b/i)).toBeNull();
    await closeArea(id);
  }
});

describe('pictures line up with their words', () => {
  it('gives each tile a row of its own, the full width', async () => {
    const areas = await openAreas();
    const list = areas.getByTestId('area-tiles');
    expect(StyleSheet.flatten(list.props.style).flexDirection).not.toBe('row');
    for (const tile of areas.getAllByTestId(/^area-tile-[a-z]+-press$/)) {
      expect(StyleSheet.flatten(tile.props.style).flexBasis).toBeUndefined();
    }
  });

  it('sets a tile’s picture beside its name and verdict, the words read from the left', async () => {
    const areas = await openAreas();
    const tile = areas.getByTestId('area-tile-money');
    const row = areas.getByTestId('area-tile-money-press');
    expect(StyleSheet.flatten(row.props.style).flexDirection).toBe('row');
    expect(StyleSheet.flatten(row.props.style).alignItems).toBe('center');
    expect(within(tile).getByTestId('illustration-area-money', { includeHiddenElements: true })).toBeTruthy();
    for (const text of [copy.areaMoney, copy.areaFavourable]) {
      expect(StyleSheet.flatten(within(tile).getByText(text).props.style).textAlign).not.toBe('center');
    }
  });

  it('sets an open area’s picture beside its name, as the other cards do', async () => {
    const areas = await openAreas();
    const card = await openArea(areas, 'money');
    const top = card.getByTestId('area-money-top');
    expect(StyleSheet.flatten(top.props.style).flexDirection).toBe('row');
    expect(within(top).getByTestId('illustration-area-money', { includeHiddenElements: true })).toBeTruthy();
    expect(within(top).getByRole('header', { name: copy.areaMoney })).toBeTruthy();
  });
});

describe('pictures that follow the profile’s sex', () => {
  const hidden = { includeHiddenElements: true };

  it.each(['male', 'female'] as const)(
    'shows the %s pictures on the tiles and on an open area',
    async (sex) => {
      const areas = await openAreas(true, { ...ASHA, sex });
      for (const id of AREA_ORDER) {
        expect(within(areas.getByTestId(`area-tile-${id}`)).getByTestId(pictureFor(id, sex), hidden)).toBeTruthy();
      }
      const other = sex === 'male' ? 'female' : 'male';
      expect(areas.queryByTestId(`illustration-area-self-${other}`, hidden)).toBeNull();
      const self = await openArea(areas, 'self');
      expect(self.getByTestId(`illustration-area-self-${sex}`, hidden)).toBeTruthy();
    },
  );

  it('shows icons for Self, Career and Health until the sex is known', async () => {
    const areas = await openAreas(true, { ...ASHA, sex: null });
    for (const id of AREA_ORDER) {
      const tile = within(areas.getByTestId(`area-tile-${id}`));
      if (PERSON_AREAS.has(id)) {
        expect(tile.getByTestId(`area-tile-${id}-icon`, hidden)).toBeTruthy();
        expect(tile.queryByTestId(new RegExp(`^illustration-area-${id}`), hidden)).toBeNull();
      } else {
        expect(tile.getByTestId(`illustration-area-${id}`, hidden)).toBeTruthy();
      }
    }
    const career = await openArea(areas, 'career');
    expect(career.getByTestId('area-career-icon', hidden)).toBeTruthy();
  });
});
