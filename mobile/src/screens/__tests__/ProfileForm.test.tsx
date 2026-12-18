import { act, fireEvent, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { copy, fill } from '../../copy';
import type { Store } from '../../store/store';
import { ProfileFormScreen } from '../ProfileFormScreen';
import { palette, radius } from '../../theme/tokens';
import {
  cancelPicker,
  CHART,
  freshStore,
  HUBLI_PLACE,
  pick,
  refused,
  renderScreen,
  screenApi,
  settle,
  VERSIONS,
} from './harness';

let store: Store & { close(): void };

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'queueMicrotask', 'nextTick'] });
  store = await freshStore();
});

afterEach(() => {
  store.close();
  jest.useRealTimers();
});

async function seen() {
  await store.setMeta('privacy_seen', '1');
}

async function fillForm({
  name = 'Asha',
  sex = copy.profileSexFemale as string | null,
  dob = new Date(1990, 3, 2),
  tob = new Date(2000, 0, 1, 6, 30),
} = {}) {
  await fireEvent.changeText(screen.getByLabelText(copy.profileName), name);
  if (sex) await fireEvent.press(screen.getByRole('button', { name: sex }));
  await pick(copy.profileDob, 'date-picker', dob);
  await pick(copy.profileTob, 'time-picker', tob);
  await fireEvent.changeText(screen.getByLabelText(copy.placeTown), 'hubli');
  await settle();
  await fireEvent.press(screen.getByText('Hubli'));
}

async function continueToConfirm() {
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.profileContinue }));
  });
}

it('will not continue until every detail is there', async () => {
  await seen();
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);

  expect(screen.getByText(copy.exactTimeNeeded)).toBeTruthy();
  expect(screen.getByRole('button', { name: copy.profileContinue })).toBeDisabled();

  await fireEvent.changeText(screen.getByLabelText(copy.profileName), 'Asha');
  expect(screen.getByRole('button', { name: copy.profileContinue })).toBeDisabled();

  await fillForm();
  expect(screen.getByRole('button', { name: copy.profileContinue })).toBeEnabled();
});

it('asks the server nothing until the privacy notice is accepted', async () => {
  const api = screenApi();
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, api, store);

  expect(screen.getByText(copy.privacyNotice)).toBeTruthy();
  expect(screen.queryByLabelText(copy.profileName)).toBeNull();
  expect(api.chartCalls).toHaveLength(0);

  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.privacyAccept }));
  });

  expect(screen.getByLabelText(copy.profileName)).toBeTruthy();
  expect(await store.getMeta('privacy_seen')).toBe('1');
});

it('shows the details back for checking', async () => {
  await seen();
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);

  await fillForm();
  await continueToConfirm();

  for (const shown of ['Asha', '2 April 1990', '6:30 AM', HUBLI_PLACE.name, 'UTC+5:30']) {
    expect(screen.getByText(shown)).toBeTruthy();
  }
});

it('names the zone neither under the chosen place nor in the check', async () => {
  await seen();
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);

  await fillForm();
  expect(screen.getByText(HUBLI_PLACE.name)).toBeTruthy();
  expect(screen.queryByText(/Asia\/Kolkata/)).toBeNull();

  await continueToConfirm();
  expect(screen.getByRole('button', { name: copy.profileSave })).toBeTruthy();
  expect(screen.queryByText(/Asia\/Kolkata/)).toBeNull();
});

it('offers both clocks when the birth time happened twice', async () => {
  await seen();
  const api = screenApi([
    refused('AMBIGUOUS_TIME', { offsets_minutes: [-300, -240] }),
    { ok: true, data: CHART, versions: VERSIONS },
  ]);
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, api, store);

  await fillForm();
  await continueToConfirm();

  const before = fill(copy.profileBeforeChange, { offset: 'UTC-4:00' });
  const after = fill(copy.profileAfterChange, { offset: 'UTC-5:00' });
  expect(screen.getByText(before)).toBeTruthy();
  expect(screen.getByText(after)).toBeTruthy();

  await act(async () => {
    await fireEvent.press(screen.getByText(before));
  });

  expect(api.chartCalls).toHaveLength(2);
  expect(api.chartCalls[1].utc_offset_minutes).toBe(-240);
});

it('explains a birth time the clocks skipped', async () => {
  await seen();
  const api = screenApi([refused('NONEXISTENT_TIME')]);
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, api, store);

  await fillForm();
  await continueToConfirm();

  expect(screen.getByText(copy.profileNonexistent)).toBeTruthy();
});

it('sends and keeps an offset the reader set by hand', async () => {
  await seen();
  const api = screenApi();
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, api, store);

  await fillForm();
  await fireEvent.press(screen.getByRole('button', { name: copy.profileAdvanced }));
  await fireEvent.changeText(screen.getByLabelText(copy.profileOffsetMinutes), '291');
  await continueToConfirm();
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.profileSave }));
  });

  expect(api.chartCalls[0].utc_offset_minutes).toBe(291);
  expect((await store.listProfiles())[0].utcOffsetMinutes).toBe(291);
});

it('saves one profile when Save is pressed twice in a row', async () => {
  await seen();
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);

  await fillForm();
  await continueToConfirm();
  const save = screen.getByRole('button', { name: copy.profileSave });
  await act(async () => {
    void fireEvent.press(save);
    void fireEvent.press(save);
  });

  expect(await store.listProfiles()).toHaveLength(1);
});

it('says where the first profile is kept', async () => {
  await seen();
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);

  await fillForm();
  await continueToConfirm();
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.profileSave }));
  });

  expect(screen.getByText(copy.firstSave)).toBeTruthy();
});

it('does not repeat that for the second profile', async () => {
  await seen();
  await store.saveProfile(
    {
      id: 'first',
      name: 'Ravi',
      dob: '1985-01-01',
      tob: '10:00',
      place: HUBLI_PLACE,
      utcOffsetMinutes: null,
      sex: 'male',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    CHART,
    VERSIONS,
  );
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);

  await fillForm();
  await continueToConfirm();
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.profileSave }));
  });

  expect(screen.queryByText(copy.firstSave)).toBeNull();
  expect(await store.listProfiles()).toHaveLength(2);
});

it('keeps the same profile when it is edited', async () => {
  await seen();
  const moved = {
    ...CHART,
    planets: { ...CHART.planets, Moon: { ...CHART.planets.Moon, sign: 'Leo' as const } },
  };
  await store.saveProfile(
    {
      id: 'first',
      name: 'Ravi',
      dob: '1985-01-01',
      tob: '10:00',
      place: HUBLI_PLACE,
      utcOffsetMinutes: null,
      sex: 'male',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    CHART,
    VERSIONS,
  );
  await renderScreen(<ProfileFormScreen profileId="first" onDone={jest.fn()} />, screenApi([
    { ok: true, data: moved, versions: VERSIONS },
  ]), store);

  await fireEvent.changeText(screen.getByLabelText(copy.profileName), 'Ravi Kumar');
  await continueToConfirm();
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.profileSave }));
  });

  const profiles = await store.listProfiles();
  expect(profiles).toHaveLength(1);
  expect(profiles[0]).toMatchObject({ id: 'first', name: 'Ravi Kumar' });
  expect((await store.getChart('first'))?.value).toEqual(moved);
});

it('keeps what was typed when the server cannot be reached', async () => {
  await seen();
  const api = screenApi([{ ok: false, failure: { kind: 'offline' } }]);
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, api, store);

  await fillForm();
  await continueToConfirm();

  expect(screen.getByText(copy.offline)).toBeTruthy();
  expect(screen.getByLabelText(copy.profileName).props.value).toBe('Asha');
  expect(screen.getByText(HUBLI_PLACE.name)).toBeTruthy();
});

it('takes nothing from a picker the reader cancelled', async () => {
  await seen();
  await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);

  await fireEvent.changeText(screen.getByLabelText(copy.profileName), 'Asha');
  await cancelPicker(copy.profileDob, 'date-picker');
  await cancelPicker(copy.profileTob, 'time-picker');

  // Both fields are still unchosen: a cancel must not enter 1 January 2000.
  expect(screen.getAllByText(copy.profileNotChosen)).toHaveLength(2);
  expect(screen.getByRole('button', { name: copy.profileContinue })).toBeDisabled();
});

describe('the pastel first run', () => {
  const hidden = { includeHiddenElements: true };

  it('welcomes a first reader with the picture, above the privacy notice', async () => {
    await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);
    await settle();
    expect(screen.getByText(copy.privacyNotice)).toBeTruthy();
    expect(screen.getByTestId('illustration-welcome', hidden)).toBeTruthy();
  });

  it('keeps the picture above the form for the first profile', async () => {
    await seen();
    await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);
    await settle();
    expect(screen.getByTestId('illustration-welcome', hidden)).toBeTruthy();
  });

  it('leaves the picture off once a profile is saved', async () => {
    await seen();
    await store.saveProfile(
      {
        id: 'asha',
        name: 'Asha',
        dob: '1990-04-02',
        tob: '06:30',
        place: HUBLI_PLACE,
        utcOffsetMinutes: null,
        sex: 'female',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      CHART,
      VERSIONS,
    );
    await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);
    await settle();
    expect(screen.queryByTestId('illustration-welcome', hidden)).toBeNull();
  });

  it('fills text boxes lavender-grey, with rounded corners and no border', async () => {
    await seen();
    await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);
    await settle();
    for (const label of [copy.profileName, copy.placeTown]) {
      const style = StyleSheet.flatten(screen.getByLabelText(label).props.style);
      expect([label, style.backgroundColor, style.borderWidth, style.borderRadius]).toEqual([
        label,
        palette.surface,
        0,
        radius.sm,
      ]);
    }
  });
});

describe('the sex of a profile', () => {
  const pill = (name: string) => screen.getByRole('button', { name });

  it('will not continue until Male or Female is chosen', async () => {
    await seen();
    await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);
    await fillForm({ sex: null });
    const go = () => screen.getByRole('button', { name: copy.profileContinue });
    expect(go().props.accessibilityState?.disabled).toBe(true);
    await fireEvent.press(pill(copy.profileSexMale));
    expect(go().props.accessibilityState?.disabled).toBe(false);
  });

  it('marks the chosen one as selected, and only that one', async () => {
    await seen();
    await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);
    await fireEvent.press(pill(copy.profileSexMale));
    expect(pill(copy.profileSexMale).props.accessibilityState?.selected).toBe(true);
    expect(pill(copy.profileSexFemale).props.accessibilityState?.selected).toBe(false);
  });

  it('shows the sex back for checking, and saves it with the profile', async () => {
    await seen();
    const api = screenApi();
    await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, api, store);
    await fillForm({ sex: copy.profileSexMale });
    await continueToConfirm();
    expect(screen.getByText(copy.profileSexMale)).toBeTruthy();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: copy.profileSave }));
    });
    expect((await store.listProfiles())[0].sex).toBe('male');
    // The sex stays on the phone: the chart request carries none of it.
    expect(JSON.stringify(api.chartCalls[0])).not.toMatch(/sex|male/i);
  });

  it('shows the saved sex when a profile is edited, and keeps it', async () => {
    await seen();
    await store.saveProfile(
      {
        id: 'first',
        name: 'Ravi',
        sex: 'male',
        dob: '1985-01-01',
        tob: '10:00',
        place: HUBLI_PLACE,
        utcOffsetMinutes: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      CHART,
      VERSIONS,
    );
    await renderScreen(<ProfileFormScreen profileId="first" onDone={jest.fn()} />, screenApi(), store);
    await settle();
    expect(pill(copy.profileSexMale).props.accessibilityState?.selected).toBe(true);
    await continueToConfirm();
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: copy.profileSave }));
    });
    expect((await store.getProfile('first'))?.sex).toBe('male');
  });
});

describe('a Continue that cannot be pressed yet', () => {
  const missing = (fields: string) => fill(copy.profileStillNeeded, { fields });

  it('names what is still needed, and drops each detail once it is there', async () => {
    await seen();
    await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);
    expect(
      screen.getByText(missing('name, sex, date of birth, time of birth, birth place')),
    ).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText(copy.profileName), 'Asha');
    await fireEvent.press(screen.getByRole('button', { name: copy.profileSexFemale }));
    expect(screen.getByText(missing('date of birth, time of birth, birth place'))).toBeTruthy();

    await fillForm();
    expect(screen.queryByText(/^Still needed/)).toBeNull();
  });

  it('says the place is still needed when a town was typed but no match was chosen', async () => {
    await seen();
    await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, screenApi(), store);
    await fireEvent.changeText(screen.getByLabelText(copy.profileName), 'Asha');
    await fireEvent.press(screen.getByRole('button', { name: copy.profileSexFemale }));
    await pick(copy.profileDob, 'date-picker', new Date(1990, 3, 2));
    await pick(copy.profileTob, 'time-picker', new Date(2000, 0, 1, 6, 30));
    await fireEvent.changeText(screen.getByLabelText(copy.placeTown), 'hubli');
    await settle();
    // The match is listed but not tapped.
    expect(screen.getByText('Hubli')).toBeTruthy();
    expect(screen.getByRole('button', { name: copy.profileContinue })).toBeDisabled();
    expect(screen.getByText(missing('birth place'))).toBeTruthy();
  });
});

describe('while the chart is being worked out', () => {
  it('says so on the button, and the button cannot be pressed again', async () => {
    await seen();
    const api = { ...screenApi(), chart: () => new Promise<never>(() => {}) };
    await renderScreen(<ProfileFormScreen onDone={jest.fn()} />, api, store);
    await fillForm();
    await continueToConfirm();
    const busy = screen.getByRole('button', { name: copy.chartLoading });
    expect(busy).toBeDisabled();
    expect(screen.queryByRole('button', { name: copy.profileContinue })).toBeNull();
  });
});
