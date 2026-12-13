import { fireEvent, screen } from '@testing-library/react-native';
import React from 'react';

import { copy } from '../../copy';
import type { Profile, Store } from '../../store/store';
import {
  CHART,
  freshStore,
  HUBLI_PLACE,
  renderScreen,
  screenApi,
  VERSIONS,
} from '../../screens/__tests__/harness';
import { ProfileSwitcher } from '../ProfileSwitcher';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (href: string) => mockPush(href) } }));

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
  mockPush.mockClear();
  store = await freshStore();
  await store.saveProfile(ASHA, CHART, VERSIONS);
});

afterEach(() => {
  store.close();
});

it('reaches the profile list by tapping the name', async () => {
  await renderScreen(<ProfileSwitcher />, screenApi(), store);

  await fireEvent.press(await screen.findByText(ASHA.name));

  expect(mockPush).toHaveBeenCalledWith('/profiles');
});

it('tells a screen reader that the name leads somewhere', async () => {
  await renderScreen(<ProfileSwitcher />, screenApi(), store);

  const name = await screen.findByRole('button', { name: ASHA.name });
  expect(name.props.accessibilityHint).toBe(copy.profileManageHint);
});
