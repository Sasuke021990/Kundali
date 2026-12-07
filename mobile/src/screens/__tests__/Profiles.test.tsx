import { act, fireEvent, screen, within } from '@testing-library/react-native';
import React from 'react';

import { copy } from '../../copy';
import type { Profile, Store } from '../../store/store';
import { ProfileSwitcher } from '../../ui/ProfileSwitcher';
import { ProfilesScreen } from '../ProfilesScreen';
import { CHART, freshStore, HUBLI_PLACE, renderScreen, screenApi, VERSIONS } from './harness';

let store: Store & { close(): void };

function profile(id: string, name: string, createdAt: string): Profile {
  return {
    id,
    name,
    dob: '1990-04-02',
    tob: '06:30',
    place: HUBLI_PLACE,
    utcOffsetMinutes: null,
    createdAt,
  };
}

const ASHA = profile('asha', 'Asha', '2026-01-01T00:00:00.000Z');
const RAVI = profile('ravi', 'Ravi', '2026-02-01T00:00:00.000Z');

beforeEach(async () => {
  store = await freshStore();
  await store.saveProfile(ASHA, CHART, VERSIONS);
  await store.saveProfile(RAVI, CHART, VERSIONS);
});

afterEach(() => {
  store.close();
});

function row(id: string) {
  return within(screen.getByTestId(`profile-${id}`));
}

it('marks the default profile', async () => {
  await renderScreen(<ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} />, screenApi(), store);

  expect(row('asha').getByText(copy.profileDefault)).toBeTruthy();
  expect(row('ravi').queryByText(copy.profileDefault)).toBeNull();
});

it('asks before it deletes a profile', async () => {
  await renderScreen(<ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} />, screenApi(), store);

  await fireEvent.press(row('ravi').getByRole('button', { name: copy.profileDelete }));

  expect(screen.getByText(copy.profileDeleteAsk)).toBeTruthy();
  expect(await store.listProfiles()).toHaveLength(2);

  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.profileDeleteYes }));
  });

  expect((await store.listProfiles()).map((saved) => saved.id)).toEqual(['asha']);
  expect(screen.queryByTestId('profile-ravi')).toBeNull();
});

it('keeps the profile when the reader backs out', async () => {
  await renderScreen(<ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} />, screenApi(), store);

  await fireEvent.press(row('ravi').getByRole('button', { name: copy.profileDelete }));
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.profileDeleteNo }));
  });

  expect(await store.listProfiles()).toHaveLength(2);
  expect(screen.queryByText(copy.profileDeleteAsk)).toBeNull();
});

it('moves the default when the reader asks for it', async () => {
  await renderScreen(<ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} />, screenApi(), store);

  await act(async () => {
    await fireEvent.press(row('ravi').getByRole('button', { name: copy.profileMakeDefault }));
  });

  expect(await store.getDefaultProfileId()).toBe('ravi');
  expect(row('ravi').getByText(copy.profileDefault)).toBeTruthy();
});

it('shows another profile without making it the default', async () => {
  await renderScreen(<ProfileSwitcher />, screenApi(), store);

  expect(screen.getByText('Asha')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: copy.profileChange }));
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: 'Ravi' }));
  });

  expect(screen.getByText('Ravi')).toBeTruthy();
  expect(await store.getDefaultProfileId()).toBe('asha');
});
