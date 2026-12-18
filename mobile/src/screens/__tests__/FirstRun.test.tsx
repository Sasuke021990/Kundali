import { screen } from '@testing-library/react-native';
import React from 'react';

import type { Profile, Store } from '../../store/store';
import { CHART, freshStore, HUBLI_PLACE, renderScreen, screenApi, VERSIONS } from './harness';

// Only the two navigation primitives are stood in for: Tabs marks itself and
// renders its screens' titles, and a Redirect says where it would have sent
// the reader. What is under test is the layout's own decision, not
// expo-router.
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  const React = jest.requireActual('react') as typeof import('react');
  const Tabs = ({ children }: { children?: React.ReactNode }) =>
    React.createElement(React.Fragment, null, React.createElement(Text, null, 'tabs'), children);
  (Tabs as unknown as { Screen: (p: { options?: { title?: string } }) => React.ReactElement }).Screen =
    ({ options }) => React.createElement(Text, null, `tab ${options?.title ?? ''}`);
  return {
    Tabs,
    Redirect: ({ href }: { href: string }) => React.createElement(Text, null, `redirect ${href}`),
  };
});

// eslint-disable-next-line import/first
import TabsLayout from '../../app/(tabs)/_layout';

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

beforeEach(async () => {
  store = await freshStore();
});

afterEach(() => {
  store.close();
});

it('sends a reader with nothing saved to the profile form', async () => {
  await renderScreen(<TabsLayout />, screenApi(), store);

  expect(screen.getByText('redirect /profile/new')).toBeTruthy();
  expect(screen.queryByText('tabs')).toBeNull();
});

it('does not redirect while the profiles are still being read', async () => {
  // The list starts empty before the store answers. Acting on that would throw
  // every reader with a saved profile at the form on each cold start.
  await store.saveProfile(ASHA, CHART, VERSIONS);
  const slow = {
    ...store,
    listProfiles: () => new Promise<Profile[]>(() => {}),
  } as unknown as Store;

  await renderScreen(<TabsLayout />, screenApi(), slow);

  expect(screen.getByText('tabs')).toBeTruthy();
  expect(screen.queryByText('redirect /profile/new')).toBeNull();
});

it('leaves a reader with a saved profile on the tabs', async () => {
  await store.saveProfile(ASHA, CHART, VERSIONS);

  await renderScreen(<TabsLayout />, screenApi(), store);

  expect(screen.getByText('tabs')).toBeTruthy();
  expect(screen.queryByText('redirect /profile/new')).toBeNull();
});


it('sends a reader to the form when they delete their last profile', async () => {
  // Review Focus 4. The redirect does not distinguish a first run from this,
  // and should not: the app can do nothing either way. What it must not do is
  // strand them in a form with no way out, which is why Done falls back to
  // replacing the tabs.
  await store.saveProfile(ASHA, CHART, VERSIONS);
  await store.deleteProfile(ASHA.id);

  await renderScreen(<TabsLayout />, screenApi(), store);

  expect(screen.getByText('redirect /profile/new')).toBeTruthy();
});



it('offers five tabs, and Profiles is not one of them', async () => {
  await store.saveProfile(ASHA, CHART, VERSIONS);

  await renderScreen(<TabsLayout />, screenApi(), store);

  for (const title of ['Today', 'Life', 'Chart', 'Future', 'Match']) {
    expect(screen.getByText(`tab ${title}`)).toBeTruthy();
  }
  // Switching person is what a reader does often and the header already does
  // it; managing profiles is rare, and was spending a slot in the bar on it.
  expect(screen.queryByText('tab Profiles')).toBeNull();
  expect(screen.getAllByText(/^tab /)).toHaveLength(5);
});
