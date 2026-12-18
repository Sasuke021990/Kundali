import { act, fireEvent, screen, within } from '@testing-library/react-native';
import React from 'react';

import { copy } from '../../copy';
import type { Profile, Store } from '../../store/store';
import { useSelectedProfile } from '../../services';
import { ProfileSwitcher } from '../../ui/ProfileSwitcher';
import { Text } from '../../ui/Text';
import { ProfilesScreen } from '../ProfilesScreen';
import { CHART, freshStore, HUBLI_PLACE, renderScreen, screenApi, VERSIONS } from './harness';

let store: Store & { close(): void };

function profile(id: string, name: string, createdAt: string): Profile {
  return {
    id,
    name,
    sex: name === 'Ravi' ? 'male' : 'female',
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

it('marks the profile that is the reader\'s own', async () => {
  await renderScreen(<ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} onDone={jest.fn()} />, screenApi(), store);

  expect(row('asha').getByText(copy.profileIsMine)).toBeTruthy();
  expect(row('ravi').queryByText(copy.profileIsMine)).toBeNull();
});

it('asks before it deletes a profile', async () => {
  await renderScreen(<ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} onDone={jest.fn()} />, screenApi(), store);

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
  await renderScreen(<ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} onDone={jest.fn()} />, screenApi(), store);

  await fireEvent.press(row('ravi').getByRole('button', { name: copy.profileDelete }));
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.profileDeleteNo }));
  });

  expect(await store.listProfiles()).toHaveLength(2);
  expect(screen.queryByText(copy.profileDeleteAsk)).toBeNull();
});

it('moves which profile is the reader\'s own when they ask', async () => {
  await renderScreen(<ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} onDone={jest.fn()} />, screenApi(), store);

  await act(async () => {
    await fireEvent.press(row('ravi').getByRole('button', { name: copy.profileMakeMine }));
  });

  expect(await store.getDefaultProfileId()).toBe('ravi');
  expect(row('ravi').getByText(copy.profileIsMine)).toBeTruthy();
});

it('tells the rest of the app, which says whose chapter is whose', async () => {
  function Own() {
    return <Text>{`own: ${useSelectedProfile().ownId}`}</Text>;
  }
  await renderScreen(
    <>
      <Own />
      <ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} onDone={jest.fn()} />
    </>,
    screenApi(),
    store,
  );
  expect(screen.getByText('own: asha')).toBeTruthy();

  await act(async () => {
    await fireEvent.press(row('ravi').getByRole('button', { name: copy.profileMakeMine }));
  });

  expect(screen.getByText('own: ravi')).toBeTruthy();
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


it('groups the list into the reader\'s own profile and the others', async () => {
  await renderScreen(<ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} onDone={jest.fn()} />, screenApi(), store);

  expect(screen.getByRole('header', { name: copy.profileMine })).toBeTruthy();
  expect(screen.getByRole('header', { name: copy.profileOthers })).toBeTruthy();
  expect(row('asha').getByText(copy.profileIsMine)).toBeTruthy();
  expect(row('ravi').queryByText(copy.profileIsMine)).toBeNull();
  expect(row('ravi').getByRole('button', { name: copy.profileMakeMine })).toBeTruthy();
});

it('shows no others heading when only one profile is saved', async () => {
  // Review Focus 4 reaches here too: with one profile left there is nobody
  // else to head, and a heading over nothing reads as a loading failure.
  await store.deleteProfile('ravi');
  await renderScreen(<ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} onDone={jest.fn()} />, screenApi(), store);

  expect(screen.getByRole('header', { name: copy.profileMine })).toBeTruthy();
  expect(screen.queryByText(copy.profileOthers)).toBeNull();
});


it('offers a way back, now that it is not a tab', async () => {
  // Pushed from the name at the top of a screen, with headerShown false on
  // the root stack: nothing else on this screen leads anywhere. The form has
  // the same problem and the same answer.
  const onDone = jest.fn();
  await store.saveProfile(ASHA, CHART, VERSIONS);

  await renderScreen(
    <ProfilesScreen onAdd={jest.fn()} onEdit={jest.fn()} onDone={onDone} />,
    screenApi(),
    store,
  );

  await fireEvent.press(await screen.findByRole('button', { name: copy.profileDone }));

  expect(onDone).toHaveBeenCalled();
});
