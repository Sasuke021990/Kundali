import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { copy } from '../../copy';
import { PlacePicker } from '../PlacePicker';
import { candidate, fakePlacesApi, page, VERSIONS } from './fakePlacesApi';

beforeEach(() => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'queueMicrotask', 'nextTick'] });
});

afterEach(() => {
  jest.useRealTimers();
});

async function type(label: string, text: string) {
  await fireEvent.changeText(screen.getByLabelText(label), text);
}

async function settle(ms = 300) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

it('tells the reader when nothing matched', async () => {
  const api = fakePlacesApi({ search: async () => page(0, 0) });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);

  await type(copy.placeTown, 'zzzzz');
  await settle();

  expect(screen.getByText(copy.placeNotFound)).toBeTruthy();
});

it('hands back the place the reader tapped', async () => {
  const onPick = jest.fn();
  const api = fakePlacesApi({
    search: async () => ({
      ok: true,
      data: { candidates: [candidate()], total: 1 },
      versions: VERSIONS,
    }),
  });
  await render(<PlacePicker api={api} onPick={onPick} />);

  await type(copy.placeTown, 'hubli');
  await settle();
  await fireEvent.press(screen.getByText('Hubli'));

  expect(onPick).toHaveBeenCalledWith({
    name: 'Hubli, Dharwad, Karnataka, India',
    latitude: 15.3647,
    longitude: 75.124,
    elevationM: 650,
    timezone: 'Asia/Kolkata',
  });
});

it('says how far a row is from the town the reader knows', async () => {
  const api = fakePlacesApi({
    search: async () => ({
      ok: true,
      data: {
        candidates: [candidate({ near: { distance_km: 21.6, name: 'Dharwad' } })],
        total: 1,
      },
      versions: VERSIONS,
    }),
  });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);

  await type(copy.placeTown, 'hubli');
  await settle();

  expect(screen.getByText('21.6 km from Dharwad')).toBeTruthy();
});

it('looks up the zone for coordinates the reader typed', async () => {
  const onPick = jest.fn();
  const api = fakePlacesApi();
  await render(<PlacePicker api={api} onPick={onPick} />);

  await fireEvent.press(screen.getByText(copy.placeAdvanced));
  await type(copy.placeLatitude, '15.43');
  await type(copy.placeLongitude, '75.63');
  await act(async () => {
    await fireEvent.press(screen.getByText(copy.placeUseCoordinates));
  });

  expect(api.locateCalls).toEqual([[15.43, 75.63]]);
  expect(onPick).toHaveBeenCalledWith({
    name: '15.4300, 75.6300',
    latitude: 15.43,
    longitude: 75.63,
    elevationM: null,
    timezone: 'Asia/Kolkata',
  });
});

it('refuses coordinates that are off the globe', async () => {
  const onPick = jest.fn();
  const api = fakePlacesApi();
  await render(<PlacePicker api={api} onPick={onPick} />);

  await fireEvent.press(screen.getByText(copy.placeAdvanced));
  await type(copy.placeLatitude, '95');
  await type(copy.placeLongitude, '75.63');
  await act(async () => {
    await fireEvent.press(screen.getByText(copy.placeUseCoordinates));
  });

  expect(api.locateCalls).toEqual([]);
  expect(onPick).not.toHaveBeenCalled();
  expect(screen.getByText(copy.placeCoordinateRange)).toBeTruthy();
  expect(screen.getByLabelText(copy.placeLatitude).props['aria-invalid']).toBe(true);
});

it('shows the hint about English spelling', async () => {
  await render(<PlacePicker api={fakePlacesApi()} onPick={jest.fn()} />);

  expect(screen.getByText(copy.placeHint)).toBeTruthy();
});
