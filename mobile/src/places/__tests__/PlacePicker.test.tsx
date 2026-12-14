import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { messageFor } from '../../api/failures';
import { copy, fill } from '../../copy';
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
  const api = fakePlacesApi({ districts: [], search: async () => page(0, 0) });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();
  // The town field is the way through only once a state is chosen and its
  // places carry no district, so choose Karnataka before typing.
  await chooseChip('Karnataka');

  await type(copy.placeTown, 'zzzzz');
  await settle();

  expect(screen.getByText(copy.placeNotFound)).toBeTruthy();
});

it('hands back the place the reader tapped', async () => {
  const onPick = jest.fn();
  const api = fakePlacesApi({
    districts: [],
    search: async () => ({
      ok: true,
      data: { candidates: [candidate()], total: 1 },
      versions: VERSIONS,
    }),
  });
  await render(<PlacePicker api={api} onPick={onPick} />);
  await settle();
  // The town field is the way through only once a state is chosen and its
  // places carry no district, so choose Karnataka before typing.
  await chooseChip('Karnataka');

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
    districts: [],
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
  await settle();
  // The town field is the way through only once a state is chosen and its
  // places carry no district, so choose Karnataka before typing.
  await chooseChip('Karnataka');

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
  await render(<PlacePicker api={fakePlacesApi({ districts: [] })} onPick={jest.fn()} />);
  await settle();
  // The town field is the way through only once a state is chosen and its
  // places carry no district, so choose Karnataka before typing.
  await chooseChip('Karnataka');

  expect(screen.getByText(copy.placeHint)).toBeTruthy();
});


async function chooseChip(label: string) {
  await fireEvent.press(screen.getByText(label));
  await settle();
}

it('reaches a town by four choices and no typing', async () => {
  const onPick = jest.fn();
  const api = fakePlacesApi();
  await render(<PlacePicker api={api} onPick={onPick} />);
  await settle();

  await chooseChip('Karnataka');
  await chooseChip('Dharwad');
  await chooseChip('Hubli');

  expect(onPick).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'Hubli, Dharwad, Karnataka, India' }),
  );
  expect(api.townCalls).toContainEqual({
    country: 'IN',
    state: '19',
    district: 'Dharwad',
    offset: 0,
  });
  expect(screen.queryByLabelText(copy.placeTown)).toBeNull();
});

it('says how much of a large district it is showing', async () => {
  // Review Focus 1: Hassan holds 2,431 towns against a page of 20.
  const api = fakePlacesApi({ towns: page(20, 2431) });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();
  await chooseChip('Karnataka');
  await chooseChip('Dharwad');

  expect(screen.getByText(fill(copy.placeSomeOfMany, { shown: 20, total: 2431 }))).toBeTruthy();
});

it('offers the town field in a country that has no states', async () => {
  // Review Focus 3: 19 countries have places and no states, so the cascade
  // has nowhere to go and typing is the only way through.
  const api = fakePlacesApi({ states: [] });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();

  expect(screen.queryByText(copy.placeState)).toBeNull();
  expect(screen.getByLabelText(copy.placeTown)).toBeTruthy();
});

it('offers the town field in a state whose places carry no district', async () => {
  // Review Focus 2: 36,842 rows carry none, so the district step is empty and
  // a town list cannot be asked for.
  const api = fakePlacesApi({ districts: [] });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();
  await chooseChip('Karnataka');

  expect(screen.queryByText(copy.placeDistrict)).toBeNull();
  expect(screen.getByLabelText(copy.placeTown)).toBeTruthy();
});


it('reaches a town past the first page of a large district', async () => {
  // Hassan district holds 2,431 places and the town of Hassan is row 853, so
  // a list that stops at its first 20 cannot reach most of its own district.
  const api = fakePlacesApi({
    townsFor: (offset) => (offset === 0 ? page(20, 2431) : page(20, 2431, 20)),
  });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();
  await chooseChip('Karnataka');
  await chooseChip('Dharwad');

  expect(screen.queryByText('Town 25')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: copy.placeMore }));
  await settle();

  expect(screen.getByText('Town 25')).toBeTruthy();
  expect(api.townCalls.map((call) => call.offset)).toEqual([0, 20]);
});

it('opens the town field when the reader asks to type instead', async () => {
  // A place with no district at all - 81 of them in Karnataka - is in no
  // district list, so typing has to stay reachable from the cascade.
  const api = fakePlacesApi();
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();
  await chooseChip('Karnataka');

  expect(screen.queryByLabelText(copy.placeTown)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: copy.placeTypeInstead }));

  expect(screen.getByLabelText(copy.placeTown)).toBeTruthy();
});

it('stops saying it is searching when the reader changes state', async () => {
  const api = fakePlacesApi({
    states: [
      { code: '19', name: 'Karnataka' },
      { code: '16', name: 'Tamil Nadu' },
    ],
  });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();
  await chooseChip('Karnataka');
  await chooseChip('Dharwad');
  // The state list collapses to the chosen chip, so changing it goes through
  // its Change - the second of the three, after the country's - and that is
  // the sequence that leaves the old district set for a render.
  await fireEvent.press(screen.getAllByText(copy.placeChange)[1]);
  await settle();
  await chooseChip('Tamil Nadu');

  expect(screen.queryByText(copy.placeSearching)).toBeNull();
});

it('says so when the district list cannot be read', async () => {
  const api = fakePlacesApi({
    districtsResult: { ok: false, failure: { kind: 'offline' } },
  });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();
  await chooseChip('Karnataka');

  expect(screen.getByText(messageFor({ kind: 'offline' }))).toBeTruthy();
});


it('does not blame the district list when the state list is what failed', async () => {
  // Offline in India, `states` fails and the list stays empty, which looks
  // exactly like a country that has no states. Saying "this place is in no
  // district list" would be untrue and would send the reader to a field whose
  // search is just as offline.
  const api = fakePlacesApi({ statesResult: { ok: false, failure: { kind: 'offline' } } });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();

  expect(screen.getByText(messageFor({ kind: 'offline' }))).toBeTruthy();
  expect(screen.queryByText(copy.placeNoDistricts)).toBeNull();
});

describe('finding a district by typing', () => {
  const DISTRICTS = ['Bangalore Urban', 'Bijāpur', 'Dakshina Kannada', 'Gadag', 'Hassan'];

  async function filterDistricts(text: string) {
    const api = fakePlacesApi({ districts: DISTRICTS });
    await render(<PlacePicker api={api} onPick={jest.fn()} />);
    await settle();
    await chooseChip('Karnataka');
    await fireEvent.changeText(screen.getByTestId('district-filter'), text);
    return api;
  }

  const shown = () => DISTRICTS.filter((name) => screen.queryByText(name) !== null);

  it('narrows the list as letters arrive, and asks the server nothing', async () => {
    const api = await filterDistricts('HAS');
    expect(shown()).toEqual(['Hassan']);
    await settle();
    expect(api.searchCalls).toEqual([]);
  });

  it('finds an accented name from the letters a keyboard has', async () => {
    // Karnataka's list says Bijāpur and Bīdar; nobody types it that way.
    await filterDistricts('bijapur');
    expect(shown()).toEqual(['Bijāpur']);
  });

  it('puts a name that starts with the letters before one that holds them', async () => {
    await filterDistricts('da');
    const labels = screen.getAllByText(/^(Dakshina Kannada|Gadag)$/).map((node) => node.children[0]);
    expect(labels).toEqual(['Dakshina Kannada', 'Gadag']);
    expect(shown()).toEqual(['Dakshina Kannada', 'Gadag']);
  });

  it('matches letters, not patterns', async () => {
    await filterDistricts('.*');
    expect(shown()).toEqual([]);
  });

  it('says what to do when no district matches', async () => {
    await filterDistricts('Shivamogga');
    expect(shown()).toEqual([]);
    expect(screen.getByText(copy.placeNoDistrictMatch)).toBeTruthy();
  });

  it('shows the whole list again once the box is cleared', async () => {
    await filterDistricts('has');
    await fireEvent.changeText(screen.getByTestId('district-filter'), '');
    expect(shown()).toEqual(DISTRICTS);
  });

  it('puts the box away with a choice, and brings it back empty', async () => {
    await filterDistricts('has');
    await chooseChip('Hassan');
    expect(screen.queryByTestId('district-filter')).toBeNull();

    // Country, state, district: the third Change is the district's.
    await fireEvent.press(screen.getAllByText(copy.placeChange)[2]);
    expect(screen.getByTestId('district-filter').props.value).toBe('');
    expect(shown()).toEqual(DISTRICTS);
  });
});

describe('finding a town by typing', () => {
  const HASSAN = candidate({ id: 900, name: 'Hassan', district: 'Hassan' });

  async function inHassan(options: Parameters<typeof fakePlacesApi>[0] = {}) {
    const onPick = jest.fn();
    const api = fakePlacesApi({
      districts: ['Gadag', 'Hassan'],
      towns: page(20, 2431),
      search: async () => ({
        ok: true,
        data: { candidates: [HASSAN], total: 1 },
        versions: VERSIONS,
      }),
      ...options,
    });
    await render(<PlacePicker api={api} onPick={onPick} />);
    await settle();
    await chooseChip('Karnataka');
    await chooseChip('Hassan');
    return { api, onPick };
  }

  const typeTown = (text: string) =>
    fireEvent.changeText(screen.getByTestId('town-filter'), text);

  it('searches inside the chosen district, once, when the typing stops', async () => {
    const { api, onPick } = await inHassan();
    await typeTown('h');
    await settle(100);
    await typeTown('ha');
    await settle();

    expect(api.searchCalls).toEqual([
      { country: 'IN', state: '19', district: 'Hassan', query: 'ha', offset: 0 },
    ]);
    expect(screen.queryByText('Town 0')).toBeNull();
    await fireEvent.press(screen.getByText('Hassan, Karnataka'));
    expect(onPick).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Hassan, Karnataka, India' }),
    );
  });

  it('never says nothing matched before it has looked', async () => {
    await inHassan({ search: async () => page(0, 0) });
    await typeTown('zz');
    expect(screen.queryByText(copy.placeNoTownMatch)).toBeNull();
    expect(screen.getByText(copy.placeSearching)).toBeTruthy();

    await settle();
    expect(screen.getByText(copy.placeNoTownMatch)).toBeTruthy();
  });

  it('counts the matches as matches, and pages through them', async () => {
    const { api } = await inHassan({
      search: async (request) => page(request.offset === 0 ? 20 : 5, 25, 100 + (request.offset ?? 0)),
    });
    await typeTown('town');
    await settle();
    expect(
      screen.getByText(fill(copy.placeSomeOfMatches, { shown: 20, total: 25 })),
    ).toBeTruthy();

    await fireEvent.press(screen.getByRole('button', { name: copy.placeMore }));
    await settle();
    expect(screen.getByText('Town 124')).toBeTruthy();
    expect(api.searchCalls.map((call) => call.offset)).toEqual([0, 20]);
    // The district's own list was not paged along with it.
    expect(api.townCalls.map((call) => call.offset)).toEqual([0]);
  });

  it('returns to the paged list when the box is cleared', async () => {
    const { api } = await inHassan();
    await typeTown('has');
    await settle();
    await typeTown('');

    expect(screen.getByText(fill(copy.placeSomeOfMany, { shown: 20, total: 2431 }))).toBeTruthy();
    expect(screen.getByText('Town 0')).toBeTruthy();
    expect(api.townCalls).toHaveLength(1);
  });

  it('forgets the letters when another district is chosen', async () => {
    await inHassan();
    await typeTown('has');
    await settle();
    await fireEvent.press(screen.getAllByText(copy.placeChange)[2]);
    await chooseChip('Gadag');

    expect(screen.getByTestId('town-filter').props.value).toBe('');
    expect(screen.getByText('Town 0')).toBeTruthy();
  });

  it('says so when the search could not be made', async () => {
    await inHassan({ search: async () => ({ ok: false, failure: { kind: 'offline' } }) });
    await typeTown('has');
    await settle();

    expect(screen.getByText(messageFor({ kind: 'offline' }))).toBeTruthy();
    expect(screen.queryByText(copy.placeNoTownMatch)).toBeNull();
  });
});
