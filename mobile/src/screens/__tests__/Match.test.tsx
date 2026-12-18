import { fireEvent, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import chartPartnerFixture from '../../api/__fixtures__/chart-partner.json';
import compatibilityFixture from '../../api/__fixtures__/compatibility.json';
import type {
  CompatibilityRequest,
  CompatibilityResult,
  NatalChartResult,
} from '../../api/client';
import type { ApiResult } from '../../api/failures';
import { copy } from '../../copy';
import type { Profile } from '../../store/store';
import { MatchScreen } from '../MatchScreen';
import { palette, radius } from '../../theme/tokens';
import { CHART, freshStore, HUBLI_PLACE, renderScreen, screenApi, settle, VERSIONS } from './harness';

const ANSWER = compatibilityFixture.body.result as unknown as CompatibilityResult;
const PARTNER_CHART = chartPartnerFixture.body.result as unknown as NatalChartResult;
const OFFLINE = { ok: false, failure: { kind: 'offline' } } as const;
const matchOk: ApiResult<CompatibilityResult> = { ok: true, data: ANSWER, versions: VERSIONS };

function profile(id: string, name: string): Profile {
  return {
    id,
    name,
    dob: '1990-04-02',
    tob: '06:30',
    place: HUBLI_PLACE,
    utcOffsetMinutes: null,
    sex: 'female',
    createdAt: `2026-01-0${id.length}T00:00:00.000Z`,
  };
}

const ASHA = profile('asha', 'Asha');
const BHARAT = profile('bharat', 'Bharat');

let store: Awaited<ReturnType<typeof freshStore>>;

beforeEach(async () => {
  store = await freshStore();
});

afterEach(() => {
  store.close();
});

/** The screen's api, with the compatibility calls counted. */
function countingApi(answer: ApiResult<CompatibilityResult> | 'hang') {
  const calls: CompatibilityRequest[] = [];
  const base = screenApi();
  return {
    ...base,
    calls,
    compatibility: async (request: CompatibilityRequest) => {
      calls.push(request);
      if (answer === 'hang') return new Promise<never>(() => {});
      return answer;
    },
  };
}

async function openMatch(
  people: Profile[],
  answer: ApiResult<CompatibilityResult> | 'hang' = matchOk,
) {
  for (const person of people) {
    await store.saveProfile(person, person.id === 'bharat' ? PARTNER_CHART : CHART, VERSIONS);
  }
  const api = countingApi(answer);
  await renderScreen(<MatchScreen />, api, store);
  await settle();
  return api;
}

/** Picks a name in each role, the way a reader would. */
async function chooseRoles(groom: string, bride: string) {
  await fireEvent.press(within(screen.getByTestId('role-groom')).getByText(groom));
  await fireEvent.press(within(screen.getByTestId('role-bride')).getByText(bride));
  await settle();
}

it('says it needs a profile when none is saved', async () => {
  await openMatch([]);
  expect(screen.getByText(copy.matchNoProfile)).toBeTruthy();
});

it('asks for a second profile when only one is saved', async () => {
  await openMatch([ASHA]);
  expect(screen.getByText(copy.matchNeedsTwo)).toBeTruthy();
  expect(screen.queryByTestId('match-score')).toBeNull();
});

it('names both roles, and fetches nothing until they are set', async () => {
  const api = await openMatch([ASHA, BHARAT]);
  expect(screen.getByText(copy.matchGroomRole)).toBeTruthy();
  expect(screen.getByText(copy.matchBrideRole)).toBeTruthy();
  expect(api.calls).toHaveLength(0);
  expect(screen.queryByTestId('match-score')).toBeNull();
});

it('shows the score and both breakdowns once the roles are set', async () => {
  await openMatch([ASHA, BHARAT]);
  await chooseRoles('Bharat', 'Asha');
  expect(screen.getByTestId('match-score')).toBeTruthy();
  expect(screen.getByTestId('manglik')).toBeTruthy();
  // The eight measures are the score's working, so they wait for the tap.
  expect(screen.queryByTestId('koota-list')).toBeNull();
  await fireEvent.press(screen.getByTestId('match-score-why-control'));
  expect(screen.getByTestId('koota-list')).toBeTruthy();
});

it('sends the groom as person1 and the bride as person2', async () => {
  const api = await openMatch([ASHA, BHARAT]);
  await chooseRoles('Bharat', 'Asha');
  expect(api.calls).toHaveLength(1);
  expect(api.calls[0].person1_chart).toEqual(PARTNER_CHART);
  expect(api.calls[0].person2_chart).toEqual(CHART);
});

it('will not compare a profile with itself', async () => {
  const api = await openMatch([ASHA, BHARAT]);
  await chooseRoles('Asha', 'Asha');
  expect(screen.getByText(copy.matchSameProfile)).toBeTruthy();
  expect(screen.queryByTestId('match-score')).toBeNull();
  expect(api.calls).toHaveLength(0);
});

it('fetches again when the roles are swapped, because the score is not symmetric', async () => {
  const api = await openMatch([ASHA, BHARAT]);
  await chooseRoles('Bharat', 'Asha');
  await chooseRoles('Asha', 'Bharat');
  expect(api.calls).toHaveLength(2);
  expect(api.calls[1].person1_chart).not.toEqual(api.calls[0].person1_chart);
});

it('says it is working while the call is in flight', async () => {
  await openMatch([ASHA, BHARAT], 'hang');
  await chooseRoles('Bharat', 'Asha');
  expect(screen.getByText(copy.matchLoading)).toBeTruthy();
  expect(screen.queryByText(copy.matchNothingYet)).toBeNull();
});

it('never shows the offline message on the frame the roles are set', async () => {
  // `ready` turns true on one render before the effect sets 'loading', so a
  // committed frame would read "the last attempt did not reach the server".
  await openMatch([ASHA, BHARAT], 'hang');
  await fireEvent.press(within(screen.getByTestId('role-groom')).getByText('Bharat'));
  await fireEvent.press(within(screen.getByTestId('role-bride')).getByText('Asha'));
  expect(screen.queryByText(copy.matchNothingYet)).toBeNull();
});

it('names the two roles as roles, not as positions', async () => {
  // Spec line 142 asks for roles named before the result, and the score
  // depends on which is which: compatibility.py:356 says gana points depend
  // on which chart is the groom. "First"/"Second" are positions, not names.
  await openMatch([ASHA, BHARAT]);
  for (const label of [copy.matchGroomRole, copy.matchBrideRole]) {
    expect(label).not.toMatch(/first|second/i);
  }
  expect(screen.getByText(copy.matchGroomRole)).toBeTruthy();
  expect(screen.getByText(copy.matchBrideRole)).toBeTruthy();
});

it('says what it needs when the call fails and nothing is saved', async () => {
  await openMatch([ASHA, BHARAT], OFFLINE);
  await chooseRoles('Bharat', 'Asha');
  expect(screen.getByText(copy.matchNothingYet)).toBeTruthy();
  expect(screen.queryByTestId('match-score')).toBeNull();
});

it('leads with the match picture and offers each person as a pill', async () => {
  await openMatch([ASHA, BHARAT]);
  expect(screen.getByTestId('illustration-match', { includeHiddenElements: true })).toBeTruthy();
  await fireEvent.press(within(screen.getByTestId('role-groom')).getByText('Bharat'));
  const pill = (name: string) =>
    StyleSheet.flatten(
      within(screen.getByTestId('role-groom')).getByRole('button', { name }).props.style,
    );
  expect(pill('Bharat').backgroundColor).toBe(palette.accentFill);
  expect(pill('Bharat').borderRadius).toBe(radius.pill);
  expect(pill('Asha').backgroundColor).toBe(palette.surface);
});
