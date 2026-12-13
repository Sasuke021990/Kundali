import { screen } from '@testing-library/react-native';
import React from 'react';

import { copy } from '../../copy';
import { useProfilesLoaded, useSelectedProfile } from '../../services';
import type { Profile, Store } from '../../store/store';
import { Text } from '../../ui/Text';
import { CHART, freshStore, HUBLI_PLACE, renderScreen, screenApi, VERSIONS } from './harness';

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

beforeEach(async () => {
  store = await freshStore();
});

afterEach(() => {
  store.close();
});

/** Stands in for a tab: says whether the app would send the reader to the form. */
function Gate() {
  const { profiles } = useSelectedProfile();
  const loaded = useProfilesLoaded();
  if (!loaded) return <Text>{copy.profileLoading}</Text>;
  return <Text>{profiles.length === 0 ? copy.profileFirstRun : 'has profiles'}</Text>;
}

it('sends a reader with nothing saved to the form', async () => {
  await renderScreen(<Gate />, screenApi(), store);

  expect(screen.getByText(copy.profileFirstRun)).toBeTruthy();
});

it('does not send a reader whose profiles are still loading', async () => {
  // The list starts empty before the store answers. Redirecting on that would
  // throw every reader with a saved profile at the form on each cold start.
  await store.saveProfile(ASHA, CHART, VERSIONS);
  const slow = {
    ...store,
    listProfiles: () => new Promise<Profile[]>(() => {}),
  } as unknown as Store;

  await renderScreen(<Gate />, screenApi(), slow);

  expect(screen.getByText(copy.profileLoading)).toBeTruthy();
  expect(screen.queryByText(copy.profileFirstRun)).toBeNull();
});

it('leaves a reader with a saved profile where they are', async () => {
  await store.saveProfile(ASHA, CHART, VERSIONS);

  await renderScreen(<Gate />, screenApi(), store);

  expect(screen.getByText('has profiles')).toBeTruthy();
});
