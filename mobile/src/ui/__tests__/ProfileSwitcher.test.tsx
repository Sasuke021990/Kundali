import { fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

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
  sex: 'female',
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

it('looks tappable, not just to a screen reader', async () => {
  // The Profiles tab is gone and this is the only way in. A title with no
  // underline, no accent and no chevron is a control a sighted reader cannot
  // see - and with one profile saved, the "Change" link is not there either,
  // so the row would hold nothing but a name.
  await renderScreen(<ProfileSwitcher />, screenApi(), store);

  const name = await screen.findByText(ASHA.name);
  const style = StyleSheet.flatten(name.props.style) as { textDecorationLine?: string };
  expect(style.textDecorationLine).toBe('underline');
});

it('offers the way in even when only one profile is saved', async () => {
  // profiles.length > 1 gates the switcher's own "Change" link, which is the
  // common first-run state: one profile, and this the only control.
  await renderScreen(<ProfileSwitcher />, screenApi(), store);

  expect(await screen.findByRole('button', { name: ASHA.name })).toBeTruthy();
  expect(screen.queryByText(copy.profileChange)).toBeNull();
});

it('tells a screen reader whether the list behind Change is open', async () => {
  await store.saveProfile({ ...ASHA, id: 'ravi', name: 'Ravi', sex: 'male' }, CHART, VERSIONS);
  await renderScreen(<ProfileSwitcher />, screenApi(), store);
  const change = () => screen.getByRole('button', { name: copy.profileChange });
  expect(change().props.accessibilityState?.expanded).toBe(false);
  await fireEvent.press(change());
  expect(change().props.accessibilityState?.expanded).toBe(true);
});
