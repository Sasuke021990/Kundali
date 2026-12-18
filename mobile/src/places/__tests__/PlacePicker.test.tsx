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
  await chooseState('Karnataka');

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
  await chooseState('Karnataka');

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
  await chooseState('Karnataka');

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
  await chooseState('Karnataka');

  expect(screen.getByText(copy.placeHint)).toBeTruthy();
});


/** Types three letters into a list's box, then taps the name they found. */
async function choose(box: string, letters: string, name: string) {
  await fireEvent.changeText(screen.getByTestId(box), letters);
  await fireEvent.press(screen.getByText(name));
  await settle();
}

const chooseState = (name: string, letters = name.slice(0, 3)) => choose('state-filter', letters, name);
const chooseDistrict = (name: string, letters = name.slice(0, 3)) =>
  choose('district-filter', letters, name);

it('reaches a town by three letters at each step', async () => {
  const onPick = jest.fn();
  const api = fakePlacesApi({
    search: async () => ({ ok: true, data: { candidates: [candidate()], total: 1 }, versions: VERSIONS }),
  });
  await render(<PlacePicker api={api} onPick={onPick} />);
  await settle();

  await chooseState('Karnataka', 'kar');
  await chooseDistrict('Dharwad', 'dha');
  await fireEvent.changeText(screen.getByTestId('town-filter'), 'hub');
  await settle();
  await fireEvent.press(screen.getByText('Hubli'));

  expect(onPick).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'Hubli, Dharwad, Karnataka, India' }),
  );
  expect(api.searchCalls).toEqual([
    { country: 'IN', state: '19', district: 'Dharwad', query: 'hub', offset: 0 },
  ]);
  // The district's whole list is never asked for: only matches are shown.
  expect(api.townCalls).toEqual([]);
});

it('lists no state until three letters are typed, then only the matches', async () => {
  const api = fakePlacesApi({
    states: [
      { code: '19', name: 'Karnataka' },
      { code: '16', name: 'Tamil Nadu' },
      { code: '13', name: 'Kerala' },
    ],
  });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();
  const listed = () => ['Karnataka', 'Tamil Nadu', 'Kerala'].filter((name) => screen.queryByText(name));

  expect(listed()).toEqual([]);
  expect(screen.getAllByText(copy.placeMinLetters).length).toBeGreaterThan(0);
  await fireEvent.changeText(screen.getByTestId('state-filter'), 'ke');
  expect(listed()).toEqual([]);
  await fireEvent.changeText(screen.getByTestId('state-filter'), 'ker');
  expect(listed()).toEqual(['Kerala']);
});

it('says so when no state matches the letters', async () => {
  await render(<PlacePicker api={fakePlacesApi()} onPick={jest.fn()} />);
  await settle();
  await fireEvent.changeText(screen.getByTestId('state-filter'), 'zzz');
  expect(screen.getByText(copy.placeNoStateMatch)).toBeTruthy();
});

it('changes the country by three letters, showing only the matches', async () => {
  await render(<PlacePicker api={fakePlacesApi()} onPick={jest.fn()} />);
  await settle();
  // India is chosen to begin with; its Change is the first.
  await fireEvent.press(screen.getAllByText(copy.placeChange)[0]);
  expect(screen.queryByText('Nepal')).toBeNull();
  await fireEvent.changeText(screen.getByTestId('country-filter'), 'nep');
  expect(screen.getByText('Nepal')).toBeTruthy();
  expect(screen.queryByText('India')).toBeNull();
  await fireEvent.changeText(screen.getByTestId('country-filter'), 'zzz');
  expect(screen.getByText(copy.placeNoCountryMatch)).toBeTruthy();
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
  await chooseState('Karnataka');

  expect(screen.queryByText(copy.placeDistrict)).toBeNull();
  expect(screen.getByLabelText(copy.placeTown)).toBeTruthy();
});


it('opens the town field when the reader asks to type instead', async () => {
  // A place with no district at all - 81 of them in Karnataka - is in no
  // district list, so typing has to stay reachable from the cascade.
  const api = fakePlacesApi();
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();
  await chooseState('Karnataka');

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
  await chooseState('Karnataka');
  await chooseDistrict('Dharwad');
  // The state list collapses to the chosen chip, so changing it goes through
  // its Change - the second of the three, after the country's - and that is
  // the sequence that leaves the old district set for a render.
  await fireEvent.press(screen.getAllByText(copy.placeChange)[1]);
  await settle();
  await chooseState('Tamil Nadu', 'tam');

  expect(screen.queryByText(copy.placeSearching)).toBeNull();
});

it('says so when the district list cannot be read', async () => {
  const api = fakePlacesApi({
    districtsResult: { ok: false, failure: { kind: 'offline' } },
  });
  await render(<PlacePicker api={api} onPick={jest.fn()} />);
  await settle();
  await chooseState('Karnataka');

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
  const DISTRICTS = ['Bangalore Urban', 'Bijāpur', 'Dakshina Kannada', 'Gadag', 'Hassan', 'Mandya', 'Ramanagara'];

  async function filterDistricts(text: string) {
    const api = fakePlacesApi({ districts: DISTRICTS });
    await render(<PlacePicker api={api} onPick={jest.fn()} />);
    await settle();
    await chooseState('Karnataka');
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
    await filterDistricts('man');
    const labels = screen.getAllByText(/^(Mandya|Ramanagara)$/).map((node) => node.children[0]);
    expect(labels).toEqual(['Mandya', 'Ramanagara']);
  });

  it('matches letters, not patterns', async () => {
    await filterDistricts('.*a');
    expect(shown()).toEqual([]);
  });

  it('shows no district until three letters are typed', async () => {
    await filterDistricts('');
    expect(shown()).toEqual([]);
    await fireEvent.changeText(screen.getByTestId('district-filter'), 'ha');
    expect(shown()).toEqual([]);
    expect(screen.getAllByText(copy.placeMinLetters).length).toBeGreaterThan(0);
  });

  it('says what to do when no district matches', async () => {
    await filterDistricts('Shivamogga');
    expect(shown()).toEqual([]);
    expect(screen.getByText(copy.placeNoDistrictMatch)).toBeTruthy();
  });

  it('shows nothing again once the box is cleared', async () => {
    await filterDistricts('has');
    await fireEvent.changeText(screen.getByTestId('district-filter'), '');
    expect(shown()).toEqual([]);
  });

  it('puts the box away with a choice, and brings it back empty', async () => {
    await filterDistricts('has');
    await fireEvent.press(screen.getByText('Hassan'));
    await settle();
    expect(screen.queryByTestId('district-filter')).toBeNull();

    // Country, state, district: the third Change is the district's.
    await fireEvent.press(screen.getAllByText(copy.placeChange)[2]);
    expect(screen.getByTestId('district-filter').props.value).toBe('');
    expect(shown()).toEqual([]);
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
    await chooseState('Karnataka');
    await chooseDistrict('Hassan');
    return { api, onPick };
  }

  const typeTown = (text: string) =>
    fireEvent.changeText(screen.getByTestId('town-filter'), text);

  it('lists no town until three letters are typed', async () => {
    const { api } = await inHassan();
    expect(screen.queryByText('Hassan, Karnataka')).toBeNull();
    await typeTown('ha');
    await settle();

    expect(api.searchCalls).toEqual([]);
    expect(api.townCalls).toEqual([]);
    expect(screen.getAllByText(copy.placeMinLetters).length).toBeGreaterThan(0);
  });

  it('searches inside the chosen district, once, when the typing stops', async () => {
    const { api, onPick } = await inHassan();
    await typeTown('has');
    await settle(100);
    await typeTown('hass');
    await settle();

    expect(api.searchCalls).toEqual([
      { country: 'IN', state: '19', district: 'Hassan', query: 'hass', offset: 0 },
    ]);
    await fireEvent.press(screen.getByText('Hassan, Karnataka'));
    expect(onPick).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Hassan, Karnataka, India' }),
    );
  });

  it('never says nothing matched before it has looked', async () => {
    await inHassan({ search: async () => page(0, 0) });
    await typeTown('zzz');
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
    // The district's whole list is never asked for.
    expect(api.townCalls).toEqual([]);
  });

  it('shows no towns again when the box is cleared', async () => {
    await inHassan();
    await typeTown('has');
    await settle();
    expect(screen.getByText('Hassan, Karnataka')).toBeTruthy();
    await typeTown('');
    await settle();

    expect(screen.queryByText('Hassan, Karnataka')).toBeNull();
  });

  it('forgets the letters when another district is chosen', async () => {
    await inHassan();
    await typeTown('has');
    await settle();
    await fireEvent.press(screen.getAllByText(copy.placeChange)[2]);
    await chooseDistrict('Gadag');

    expect(screen.getByTestId('town-filter').props.value).toBe('');
    expect(screen.queryByText('Hassan, Karnataka')).toBeNull();
  });

  it('says so when the search could not be made', async () => {
    await inHassan({ search: async () => ({ ok: false, failure: { kind: 'offline' } }) });
    await typeTown('has');
    await settle();

    expect(screen.getByText(messageFor({ kind: 'offline' }))).toBeTruthy();
    expect(screen.queryByText(copy.placeNoTownMatch)).toBeNull();
  });
});
