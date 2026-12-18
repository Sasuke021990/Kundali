import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { AppState, StyleSheet, type AppStateStatus } from 'react-native';

import dayFixture from '../../api/__fixtures__/panchanga-day.json';
import noSunriseFixture from '../../api/__fixtures__/panchanga-no-sunrise.json';
import nowFixture from '../../api/__fixtures__/panchanga-now.json';
import timingFixture from '../../api/__fixtures__/timing.json';
import type {
  ApiClient,
  PanchangaRequest,
  PanchangaResult,
  TimingRequest,
  TimingResult,
} from '../../api/client';
import type { ApiResult } from '../../api/failures';
import type { components } from '../../api/generated/contract';
import {
  copy,
  DIGNITY,
  fill,
  KARANA,
  NAKSHATRA,
  PLANET,
  TITHI,
  YOGA,
} from '../../copy';
import { GLOSSARY } from '../../copy/glossary';
import { describeDob, describeTime } from '../../domain/time';
import { tiles } from '../../theme/tokens';
import type { Observer } from '../../domain/observer';
import type { ConfirmedPlace, Profile, Store } from '../../store/store';
import { TodayScreen, type LocationPort } from '../TodayScreen';
import { CHART, freshStore, HUBLI_PLACE, renderScreen, settle, VERSIONS } from './harness';

type DailyPanchanga = components['schemas']['DailyPanchanga'];

const LIVE = nowFixture.body.result as unknown as PanchangaResult;
const DAY = dayFixture.body.result as unknown as PanchangaResult;
const NO_SUNRISE = noSunriseFixture.body.result as unknown as PanchangaResult;
const TIMING = timingFixture.body.result as unknown as TimingResult;

const GADAG: Observer = {
  latitude: 15.43,
  longitude: 75.63,
  elevationM: null,
  timezone: 'Asia/Kolkata',
  label: '15.43, 75.63',
};

const NEW_YORK: ConfirmedPlace = {
  name: 'Queens, New York, United States',
  latitude: 40.72,
  longitude: -73.79,
  elevationM: 10,
  timezone: 'America/New_York',
};

function profile(place: ConfirmedPlace = HUBLI_PLACE): Profile {
  return {
    id: 'asha',
    name: 'Asha',
    dob: '1990-04-02',
    tob: '06:30',
    place,
    utcOffsetMinutes: null,
    sex: 'female',
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

function day(result: PanchangaResult): ApiResult<PanchangaResult> {
  return { ok: true, data: result, versions: VERSIONS };
}

const OFFLINE = { ok: false as const, failure: { kind: 'offline' as const } };

/** The same day, but begun at yesterday's sunrise: what you get before dawn. */
function startedYesterday(result: PanchangaResult): PanchangaResult {
  const running = result.daily_panchanga as DailyPanchanga;
  return {
    ...result,
    daily_panchanga: {
      ...running,
      solar_day: {
        ...running.solar_day,
        sunrise: '2026-12-06T06:40:35+05:30',
        sunrise_current: '2026-12-06T06:40:35+05:30',
        sunrise_next: '2026-12-07T06:41:07+05:30',
      },
    },
  };
}

interface TodayApi extends ApiClient {
  panchangaCalls: PanchangaRequest[];
  timingCalls: TimingRequest[];
}

function todayApi(
  days: ApiResult<PanchangaResult>[] = [day(LIVE)],
  timings: ApiResult<TimingResult>[] = [{ ok: true, data: TIMING, versions: VERSIONS }],
): TodayApi {
  const panchangaCalls: PanchangaRequest[] = [];
  const timingCalls: TimingRequest[] = [];
  const pick = <T,>(answers: T[], made: number) => answers[Math.min(made - 1, answers.length - 1)];
  return {
    panchangaCalls,
    timingCalls,
    panchanga: async (request) => {
      panchangaCalls.push(request);
      return pick(days, panchangaCalls.length);
    },
    timing: async (request) => {
      timingCalls.push(request);
      return pick(timings, timingCalls.length);
    },
    forecast: async () => {
      throw new Error('forecast not expected');
    },
    dasha: async () => {
      throw new Error('dasha not expected');
    },
    compatibility: async () => {
      throw new Error('compatibility not expected');
    },
    districts: async () => {
      throw new Error('districts not expected');
    },
    towns: async () => {
      throw new Error('towns not expected');
    },
    locate: async () => ({
      ok: true,
      data: { elevation_assumed: true, elevation_m: 0, timezone: 'Asia/Kolkata' },
      versions: VERSIONS,
    }),
    // No states, so the picker offers its town field: these two tests are
    // about Today falling back to the picker, not about the cascade.
    states: async () => ({ ok: true, data: [], versions: VERSIONS }),
    searchPlaces: async () => ({
      ok: true,
      data: {
        candidates: [
          {
            country: 'IN',
            district: 'Dharwad',
            elevation_assumed: false,
            elevation_m: 650,
            id: 1,
            latitude: 15.3647,
            longitude: 75.124,
            name: 'Hubli',
            near: null,
            state: 'Karnataka',
            timezone: 'Asia/Kolkata',
          },
        ],
        total: 1,
      },
      versions: VERSIONS,
    }),
    chart: async () => ({ ok: true, data: CHART, versions: VERSIONS }),
  };
}

interface FakePort extends LocationPort {
  /** How many times the system permission prompt was asked for. */
  asked: number;
}

function locationPort(
  permission: 'granted' | 'denied' = 'granted',
  position = { latitude: 15.42987, longitude: 75.62971 },
): FakePort {
  const port: FakePort = {
    asked: 0,
    request: async () => {
      port.asked += 1;
      return permission;
    },
    current: async () => position,
  };
  return port;
}

let store: Store & { close(): void };

function at(iso: string) {
  jest.setSystemTime(new Date(iso));
}

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['setImmediate', 'queueMicrotask', 'nextTick'] });
  at('2026-12-07T12:00:00+05:30');
  store = await freshStore();
});

afterEach(() => {
  store.close();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

/** Skips first launch: the notice is read and the place is already known. */
async function settled() {
  await store.setMeta('privacy_seen', '1');
  await store.setMeta('observer', JSON.stringify(GADAG));
}

async function show(api: ApiClient = todayApi(), port: LocationPort = locationPort()) {
  return renderScreen(<TodayScreen locationPort={port} onAdd={jest.fn()} />, api, store);
}

it('explains itself before it asks for anything', async () => {
  const api = todayApi();
  const port = locationPort();
  await show(api, port);

  expect(await screen.findByText(copy.appName)).toBeTruthy();
  expect(screen.getByText(copy.tagline)).toBeTruthy();
  expect(screen.getByText(copy.privacyNotice)).toBeTruthy();
  expect(screen.getByText(copy.locationWhy)).toBeTruthy();
  expect(port.asked).toBe(0);
  expect(api.panchangaCalls).toHaveLength(0);
});

it('asks the phone where it is, then shows the day there', async () => {
  const api = todayApi();
  const port = locationPort();
  await show(api, port);

  await act(async () => {
    await fireEvent.press(await screen.findByRole('button', { name: copy.privacyAccept }));
  });
  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.todayUseLocation }));
  });

  expect(port.asked).toBe(1);
  expect(await screen.findByTestId('day-running')).toBeTruthy();
  // The position is rounded before it leaves the phone.
  expect(api.panchangaCalls[0]).toMatchObject({ latitude: 15.43, longitude: 75.63 });
});

it('offers the place picker when the phone will not say where it is', async () => {
  await store.setMeta('privacy_seen', '1');
  await show(todayApi(), locationPort('denied'));

  await act(async () => {
    await fireEvent.press(await screen.findByRole('button', { name: copy.todayUseLocation }));
  });

  expect(screen.getByLabelText(copy.placeTown)).toBeTruthy();
});

it('remembers the place the reader chose instead', async () => {
  await store.setMeta('privacy_seen', '1');
  const api = todayApi();
  await show(api, locationPort());

  await act(async () => {
    await fireEvent.press(await screen.findByRole('button', { name: copy.todayChoosePlace }));
  });
  await fireEvent.changeText(screen.getByLabelText(copy.placeTown), 'hubli');
  await settle();
  await act(async () => {
    await fireEvent.press(screen.getByText('Hubli'));
  });

  expect(await screen.findByTestId('day-running')).toBeTruthy();
  const kept = JSON.parse((await store.getMeta('observer')) ?? 'null') as Observer;
  expect(kept).toMatchObject({ label: HUBLI_PLACE.name, timezone: 'Asia/Kolkata' });
  // Once chosen, the place stays: the day offers no way to change it.
  expect(screen.queryByRole('button', { name: 'Change place' })).toBeNull();
  expect('todayChangePlace' in copy).toBe(false);
});

it('separates what held at sunrise from what holds now', async () => {
  await settled();
  await show();

  const sunrise = within(await screen.findByTestId('day-running-at-sunrise'));
  expect(sunrise.getByText('Krishna Chaturdashi')).toBeTruthy();
  expect(sunrise.getByText('Vishakha')).toBeTruthy();
  expect(sunrise.getByText('Atiganda')).toBeTruthy();
  expect(sunrise.getByText('Vishti')).toBeTruthy();
  expect(screen.getByText(copy.todayAtSunrise)).toBeTruthy();

  // Nothing has changed since sunrise, so there is nothing to say under Now.
  expect(screen.queryByTestId('day-running-now')).toBeNull();
});

it('says so while Rahu Kaalam is running', async () => {
  await settled();
  at('2026-12-07T08:30:00+05:30');
  await show();

  await screen.findByTestId('day-running');
  expect(
    screen.getByText(
      fill(copy.todayWindowNow, { window: copy.todayRahu, time: describeTime('09:29') }),
    ),
  ).toBeTruthy();
  expect(within(screen.getByTestId('window-rahu_kaalam')).getByText(copy.todayNow)).toBeTruthy();
});

it('marks a window that is over and drops the banner', async () => {
  await settled();
  at('2026-12-07T10:00:00+05:30');
  await show();

  await screen.findByTestId('day-running');
  expect(
    screen.queryByText(
      fill(copy.todayWindowNow, { window: copy.todayRahu, time: describeTime('09:29') }),
    ),
  ).toBeNull();
  expect(within(screen.getByTestId('window-rahu_kaalam')).getByText(copy.todayEnded)).toBeTruthy();
});

it('leads with the coming day while it is still before sunrise', async () => {
  await settled();
  at('2026-12-07T05:00:00+05:30');
  await show(todayApi([day(startedYesterday(LIVE)), day(DAY)]));

  expect(await screen.findByTestId('day-coming')).toBeTruthy();
  expect(screen.getByText(copy.beforeSunrise)).toBeTruthy();
  // The coming day is the first of the two cards, not a footnote.
  expect(screen.getAllByTestId(/^day-(coming|running)$/).map((card) => card.props.testID)).toEqual([
    'day-coming',
    'day-running',
  ]);
});

it('works the day out again once the Sun has risen on the next one', async () => {
  await settled();
  at('2026-12-07T20:00:00+05:30');
  const api = todayApi();
  await show(api);

  await screen.findByTestId('day-running');
  expect(api.panchangaCalls).toHaveLength(1);

  await act(async () => {
    jest.advanceTimersByTime(11 * 60 * 60 * 1000);
  });

  expect(api.panchangaCalls.length).toBeGreaterThan(1);
  expect(api.panchangaCalls[1]).toMatchObject({ date: '2026-12-08', at_time: '07:00:00' });
});

it('works the day out again when the app comes back to the front', async () => {
  await settled();
  const listeners: ((state: AppStateStatus) => void)[] = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((
    _type: string,
    handler: (state: AppStateStatus) => void,
  ) => {
    listeners.push(handler);
    return { remove: () => undefined };
  }) as typeof AppState.addEventListener);
  const api = todayApi();
  await show(api);

  await screen.findByTestId('day-running');
  expect(api.panchangaCalls).toHaveLength(1);

  await act(async () => {
    for (const listener of listeners) listener('active');
  });

  expect(api.panchangaCalls).toHaveLength(2);
});

it('shows the last day it has, dated, when the connection is gone', async () => {
  await settled();
  const kept = DAY.daily_panchanga as DailyPanchanga;
  await store.putResult('panchanga:15.43,75.63,Asia/Kolkata:2026-12-07', kept, VERSIONS);
  at('2026-12-08T08:00:00+05:30');
  await show(todayApi([OFFLINE]));

  expect(await screen.findByText(fill(copy.todayOld, { date: describeDob('2026-12-07') }))).toBeTruthy();
  // Nothing is happening now in a day that is over, and there are no live values.
  expect(screen.queryByText(copy.todayNow)).toBeNull();
  expect(screen.getAllByText(copy.todayEnded)).toHaveLength(3);
  expect(screen.getByRole('button', { name: copy.refresh })).toBeTruthy();
  // It is Tuesday. A paragraph headed "Today's summary" that opens on Monday
  // would be read before the notice that explains it.
  expect(screen.queryByTestId('day-summary')).toBeNull();
  expect(screen.queryByText(copy.todayVerdictName)).toBeNull();
  expect(screen.getByText(copy.todayVerdictNamePast)).toBeTruthy();
});

it('says plainly when there is nothing saved and no connection', async () => {
  await settled();
  await show(todayApi([OFFLINE]));

  expect(await screen.findByText(copy.offline)).toBeTruthy();
  expect(screen.getByRole('button', { name: copy.refresh })).toBeTruthy();
  expect(screen.queryByTestId('windows')).toBeNull();
});

it('says there are no windows where the Sun does not rise', async () => {
  await settled();
  await show(todayApi([day(NO_SUNRISE)]));

  expect(await screen.findByText(copy.noSunrise)).toBeTruthy();
  expect(screen.queryByTestId('windows')).toBeNull();
});

it('shows the day to a reader who has saved no birth details', async () => {
  await settled();
  const onAdd = jest.fn();
  await renderScreen(<TodayScreen locationPort={locationPort()} onAdd={onAdd} />, todayApi(), store);

  expect(await screen.findByTestId('day-running')).toBeTruthy();
  expect(screen.queryByTestId('dasha')).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: copy.todayAddProfile }));
  expect(onAdd).toHaveBeenCalled();
});

it('adds the running period for the profile on screen', async () => {
  await settled();
  await store.saveProfile(profile(), CHART, VERSIONS);
  await show();

  const dasha = within(await screen.findByTestId('dasha'));
  await fireEvent.press(dasha.getByTestId('dasha-why-control'));
  // The first profile saved is the reader's own, so it is addressed as theirs.
  expect(dasha.getByText('Your Shani chapter runs to April 2034.')).toBeTruthy();
  expect(dasha.getByText('Chandra, to 10 October 2027')).toBeTruthy();
  expect(dasha.queryByText(/Asia\/Kolkata/)).toBeNull();
});

it('calls a chapter yours only on the profile marked as the reader’s own', async () => {
  await settled();
  await store.saveProfile(profile(), CHART, VERSIONS);
  await store.saveProfile({ ...profile(), id: 'ravi', name: 'Ravi' }, CHART, VERSIONS);
  await show();

  const dasha = within(await screen.findByTestId('dasha'));
  expect(dasha.getByText('Your Shani chapter runs to April 2034.')).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: copy.greetingChoose }));
  await act(async () => {
    await fireEvent.press(screen.getByText('Ravi'));
  });
  expect(
    await within(screen.getByTestId('dasha')).findByText('Ravi’s Shani chapter runs to April 2034.'),
  ).toBeTruthy();
  expect(screen.queryByText(/Your Shani chapter/)).toBeNull();
});

it('asks for the period at the birth place’s own clock, not the phone’s', async () => {
  await settled();
  await store.saveProfile(profile(NEW_YORK), CHART, VERSIONS);
  at('2026-12-07T08:00:00+05:30');
  const api = todayApi();
  await show(api);

  await screen.findByTestId('dasha');
  // 08:00 in Hubli is 21:30 the evening before in New York.
  expect(api.timingCalls[0]).toMatchObject({ target_date: '2026-12-06', target_time: '21:30' });
  expect(api.panchangaCalls[0]).toMatchObject({ date: '2026-12-07' });
});

it('falls back to the last period it worked out, with its date', async () => {
  await settled();
  await store.saveProfile(profile(), CHART, VERSIONS);
  at('2026-12-05T12:00:00+05:30');
  await store.putResult('timing:asha:2026-12-05', TIMING, VERSIONS, 'asha');
  at('2026-12-07T12:00:00+05:30');
  await show(todayApi([day(LIVE)], [OFFLINE]));

  const dasha = within(await screen.findByTestId('dasha'));
  await fireEvent.press(dasha.getByTestId('dasha-why-control'));
  expect(dasha.getByText('Chandra, to 10 October 2027')).toBeTruthy();
  expect(
    dasha.getByText(fill(copy.chartCalculatedOn, { date: describeDob('2026-12-05') })),
  ).toBeTruthy();
});

describe('the day verdict', () => {
  it('says what the day is for, above the detail', async () => {
    await settled();
    await show();

    const band = within(await screen.findByTestId('day-band'));
    expect(band.getByTestId('day-band-word')).toBeTruthy();
    // No profile saved, so the chart rows could not be checked.
    expect(band.getByText(copy.todayAddDetails)).toBeTruthy();
  });

  it('names the row that decided it, and shows the whole ladder on request', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    await show();

    const band = within(await screen.findByTestId('day-band'));
    expect(band.queryByText(copy.todayAddDetails)).toBeNull();
    expect(band.queryByTestId('day-band-ladder')).toBeNull();

    await fireEvent.press(band.getByTestId('day-band-why-control'));
    const ladder = within(band.getByTestId('day-band-ladder'));
    expect(ladder.getByText(copy.todayLadder)).toBeTruthy();
    // Every rung the ladder could answer with a chart saved.
    expect(ladder.getByText(copy.reasonChandrashtama)).toBeTruthy();
    expect(ladder.getByText(copy.reasonWindow)).toBeTruthy();
    expect(ladder.getByText(copy.reasonCombust)).toBeTruthy();
    expect(ladder.getByText(copy.reasonOrdinary)).toBeTruthy();
  });

  it('shows the day lord as a word, never as the server’s code', async () => {
    await settled();
    await show();

    const card = within(await screen.findByTestId('day-running'));
    expect(card.getByText('Chandra')).toBeTruthy();
    expect(card.queryByText('MOON')).toBeNull();
  });

  it('lets the reader look up a term from the detail rows', async () => {
    await settled();
    await show();

    // The card names the tithi twice, at sunrise and now; either will do.
    await screen.findByTestId('day-running');
    const section = within(screen.getByTestId('day-running-at-sunrise'));
    await fireEvent.press(section.getByRole('button', { name: copy.todayTithi }));
    expect(screen.getByText(GLOSSARY.tithi.what)).toBeTruthy();
  });
});

describe('the period card', () => {
  it('names the chapter, its lord’s strength and the next change', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    await show();

    const card = within(await screen.findByTestId('dasha'));
    await fireEvent.press(card.getByTestId('dasha-why-control'));
    // What the chapter is about, from the mahadasha lord.
    expect(card.getByText(PLANET.Saturn)).toBeTruthy();
    // Strong in this chart, read from the saved chart and not a new call.
    expect(card.getByText(fill(DIGNITY.Own, { planet: 'Shani' }))).toBeTruthy();
    // The soonest change, with the lord that takes over.
    expect(
      card.getByText(
        'Next change on 11 February 2027, when Budha takes over the current stretch.',
      ),
    ).toBeTruthy();
  });

  it.each([
    ['only the stretch', { pratyantardasha: 'A' }, 'stretch'],
    ['the stretch and the period', { pratyantardasha: 'A', antardasha: 'A' }, 'period'],
    ['all three', { pratyantardasha: 'A', antardasha: 'A', mahadasha: 'A' }, 'chapter'],
  ])('when %s end together, says the widest one is what changes', async (_name, sooner, level) => {
    // The last stretch of a chapter ends on the day the chapter does. Calling
    // that a change of stretch would hide the larger news.
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    const periods = { ...TIMING.active_dasha.periods! };
    for (const key of Object.keys(periods) as (keyof typeof periods)[]) {
      periods[key] = { ...periods[key]!, end: key in sooner ? '2027-02-11' : '2030-01-01' };
    }
    const timing = {
      ...TIMING,
      active_dasha: { ...TIMING.active_dasha, periods },
    } as TimingResult;
    await show(todayApi([day(LIVE)], [{ ok: true, data: timing, versions: VERSIONS }]));

    const card = within(await screen.findByTestId('dasha'));
    expect(
      card.getByText(
        new RegExp(`^Next change on 11 February 2027, when \\w+ takes over the current ${level}\\.$`),
      ),
    ).toBeTruthy();
  });

  it('a response without period dates names the lords and gives no dates', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    const older = {
      ...TIMING,
      active_dasha: {
        active_period_string: TIMING.active_dasha.active_period_string,
        mahadasha: TIMING.active_dasha.mahadasha,
        antardasha: TIMING.active_dasha.antardasha,
        pratyantardasha: TIMING.active_dasha.pratyantardasha,
      },
    } as TimingResult;
    await show(todayApi([day(LIVE)], [{ ok: true, data: older, versions: VERSIONS }]));

    const card = within(await screen.findByTestId('dasha'));
    await fireEvent.press(card.getByTestId('dasha-why-control'));
    expect(card.getByText('Your Shani chapter is running.')).toBeTruthy();
    expect(card.getByText('Chandra')).toBeTruthy();
    expect(card.queryByText(/Next change/)).toBeNull();
  });
});

describe('what the values mean', () => {
  it('says what today’s tithi, nakshatra, yoga and karana mean', async () => {
    await settled();
    await show();

    const sunrise = within(await screen.findByTestId('day-running-at-sunrise'));
    expect(sunrise.getByText(TITHI['Krishna Chaturdashi'])).toBeTruthy();
    expect(sunrise.getByText(NAKSHATRA.Vishakha)).toBeTruthy();
    expect(sunrise.getByText(YOGA.Atiganda)).toBeTruthy();
    expect(sunrise.getByText(KARANA.Vishti)).toBeTruthy();
  });

  it('explains the window that decided the day, not whichever one it knows', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    await show();

    // Yamaganda is running at the test's clock, so it outranks the favourable
    // star the fixture also carries.
    const band = within(await screen.findByTestId('day-band'));
    expect(band.getByText(GLOSSARY.yamaganda.why)).toBeTruthy();
    expect(band.queryByText(GLOSSARY.rahuKaalam.why)).toBeNull();
  });

  it('marks the row that decided it, so two matching rows are not a puzzle', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    await show();

    const band = within(await screen.findByTestId('day-band'));
    await fireEvent.press(band.getByTestId('day-band-why-control'));

    const window = within(band.getByTestId('day-band-rung-window'));
    expect(window.getByText(copy.ladderDecided)).toBeTruthy();
    // The favourable star also applies, and must not claim to have decided.
    const kind = within(band.getByTestId('day-band-rung-taraKind'));
    expect(kind.getByText(copy.ladderYes)).toBeTruthy();
    expect(kind.queryByText(copy.ladderDecided)).toBeNull();
  });
});

describe('the day in a paragraph', () => {
  it('opens the tab, and says what the cards below it say', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    await show();

    await screen.findByTestId('dasha');
    const summary = within(screen.getByTestId('day-summary'));
    expect(
      summary.getByText(
        'A mixed day, and you are in your Shani chapter. ' +
          'Monday belongs to Chandra, good for home and family. ' +
          'At sunrise the tithi is Krishna Chaturdashi, a day for winding down; ' +
          'Chandra sits in Vishakha, which favours a determined push; ' +
          'the yoga is Atiganda, which is obstructed; ' +
          'the karana is Vishti, traditionally avoided for auspicious work.',
      ),
    ).toBeTruthy();
    // The summary now sits inside the day card, which leads the tab.
    expect(
      screen
        .getAllByTestId(/^(day-band|dasha|day-running|windows)$/)
        .map((card) => card.props.testID)[0],
    ).toBe('day-band');
    expect(within(screen.getByTestId('day-band')).getByTestId('day-summary')).toBeTruthy();
  });

  it('does not contradict the limbs of this moment, which have moved on since', async () => {
    // By evening the karana always has. The card below shows both, labelled;
    // the paragraph has to say which of the two it is reading.
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    const evening = {
      ...LIVE,
      daily_panchanga: {
        ...LIVE.daily_panchanga!,
        instant: {
          ...LIVE.daily_panchanga!.instant!,
          tithi: { ...LIVE.daily_panchanga!.instant!.tithi, name: 'Amavasya' },
          karana: { ...LIVE.daily_panchanga!.instant!.karana, name: 'Chatushpada' },
        },
      },
    } as PanchangaResult;
    await show(todayApi([day(evening)]));

    const now = within(await screen.findByTestId('day-running-now'));
    expect(now.getByText('Amavasya')).toBeTruthy();
    expect(
      within(screen.getByTestId('day-summary')).getByText(/At sunrise the tithi is Krishna Chaturdashi/),
    ).toBeTruthy();
  });

  it('reads the day about to begin while it is still before sunrise', async () => {
    await settled();
    at('2026-12-07T05:00:00+05:30');
    const sunday = startedYesterday(LIVE);
    sunday.daily_panchanga!.solar_day.day_lord = 'SUN';
    await show(todayApi([day(sunday), day(DAY)]));

    const summary = within(await screen.findByTestId('day-summary'));
    expect(summary.getByText(/Monday belongs to Chandra/)).toBeTruthy();
  });

  it('says nothing of a chapter when no birth is saved', async () => {
    await settled();
    await show();

    const summary = within(await screen.findByTestId('day-summary'));
    expect(summary.getByText(/^A mixed day\. Monday belongs/)).toBeTruthy();
  });

  it('is not there when there is no day to sum up', async () => {
    await settled();
    await show(todayApi([OFFLINE]));

    await screen.findByText(copy.offline);
    expect(screen.queryByTestId('day-summary')).toBeNull();
  });
});

describe('every section says what it is', () => {
  it('gives each of the five a name at the left, and one heading apiece', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    at('2026-12-07T05:00:00+05:30');
    await show(todayApi([day(startedYesterday(LIVE)), day(DAY)]));
    await screen.findByTestId('dasha');

    for (const [id, name] of [
      ['day-band', copy.todayVerdictName],
      ['dasha', copy.todayPeriodName],
      ['day-coming', copy.todayComingDay],
      ['day-running', copy.todayRunningDay],
      ['windows', copy.todayWindows],
    ] as const) {
      const headings = within(screen.getByTestId(id)).getAllByRole('header');
      expect(headings).toHaveLength(1);
      expect(headings[0]).toHaveTextContent(name);
      expect(StyleSheet.flatten(headings[0].props.style).textAlign).not.toBe('center');
    }
  });
});

describe('what the day is, before what the almanac says', () => {
  it('puts the reading above the panchanga and the windows', async () => {
    // Today opened on tithi, nakshatra and yoga: almanac data, and not a
    // reading of the person at all. The verdict and the running chapter come
    // first now, and the almanac keeps its place further down.
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    await store.putResult('timing:asha:2026-12-05', TIMING, VERSIONS, 'asha');
    await show();

    await screen.findByTestId('day-band');
    const order = screen
      .getAllByTestId(/^(day-band|dasha|day-running|windows)$/)
      .map((node) => String(node.props.testID));

    expect(order.indexOf('day-band')).toBe(0);
    expect(order.indexOf('dasha')).toBeLessThan(order.indexOf('day-running'));
    expect(order.indexOf('day-running')).toBeLessThan(order.indexOf('windows'));
  });
});

describe('the greeting', () => {
  it('greets the reader by the hour at the chosen place, by their own name', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    at('2026-12-07T08:00:00+05:30');
    await show();

    expect(await screen.findByRole('header', { name: 'Good morning, Asha' })).toBeTruthy();
    expect(screen.getByText('Monday, 7 December 2026')).toBeTruthy();
    expect(screen.queryByText(/^Showing/)).toBeNull();
  });

  it.each([
    ['2026-12-07T14:00:00+05:30', 'Good afternoon, Asha'],
    ['2026-12-07T19:30:00+05:30', 'Good evening, Asha'],
  ])('at %s says %s', async (instant, greeting) => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    at(instant);
    await show();
    expect(await screen.findByRole('header', { name: greeting })).toBeTruthy();
  });

  it('keeps the owner in the greeting, and says whose chart is showing', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    await store.saveProfile({ ...profile(), id: 'ravi', name: 'Ravi' }, CHART, VERSIONS);
    await show();

    const choose = await screen.findByRole('button', { name: copy.greetingChoose });
    expect(choose).toHaveTextContent('A');
    await fireEvent.press(choose);
    await act(async () => {
      await fireEvent.press(screen.getByText('Ravi'));
    });

    expect(screen.getByRole('header', { name: 'Good afternoon, Asha' })).toBeTruthy();
    expect(screen.getByText('Showing Ravi’s chart')).toBeTruthy();
    expect(screen.getByRole('button', { name: copy.greetingChoose })).toHaveTextContent('R');
  });

  it('greets without a name when no birth is saved', async () => {
    await settled();
    await show();
    expect(await screen.findByRole('header', { name: 'Good afternoon' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: copy.greetingChoose })).toBeNull();
  });
});

describe('the pastel day', () => {
  it('puts the sunrise picture and the summary inside the day card', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    await show();

    const band = within(await screen.findByTestId('day-band'));
    expect(band.getByTestId('illustration-today', { includeHiddenElements: true })).toBeTruthy();
    const summary = band.getByTestId('day-summary');
    expect(within(summary).queryAllByRole('header')).toHaveLength(0);
    expect(StyleSheet.flatten(screen.getByTestId('day-band').props.style).backgroundColor).toBe(
      tiles.lavender.fill,
    );
  });

  it('leads the period card with the picture of the chapter’s planet', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    await show();

    const dasha = await screen.findByTestId('dasha');
    expect(
      within(dasha).getByTestId('illustration-planet-shani', { includeHiddenElements: true }),
    ).toBeTruthy();
    expect(StyleSheet.flatten(dasha.props.style).backgroundColor).toBe(tiles.butter.fill);
  });

  it('gives the four limbs of the day a tile each, in their own colours', async () => {
    await settled();
    await show();

    await screen.findByTestId('day-running');
    for (const [limb, tone] of [
      ['tithi', 'butter'],
      ['nakshatra', 'mint'],
      ['yoga', 'sky'],
      ['karana', 'peach'],
    ] as const) {
      const tile = screen.getByTestId(`day-running-${limb}`);
      expect(StyleSheet.flatten(tile.props.style).backgroundColor).toBe(tiles[tone].fill);
    }
  });

  it('tints the window that is running now', async () => {
    await settled();
    at('2026-12-07T08:30:00+05:30');
    await show();

    await screen.findByTestId('day-running');
    const running = screen.getByTestId('window-rahu_kaalam');
    expect(StyleSheet.flatten(running.props.style).backgroundColor).toBe(tiles.peach.fill);
    const over = screen.getByTestId('window-yamaganda');
    expect(StyleSheet.flatten(over.props.style).backgroundColor).not.toBe(tiles.peach.fill);
  });
});

describe('asking the sex of a profile saved before the app asked', () => {
  it('asks once, by name, and a tap saves it and puts the question away', async () => {
    await settled();
    await store.saveProfile({ ...profile(), sex: null }, CHART, VERSIONS);
    await show();

    const card = within(await screen.findByTestId('sex-question'));
    expect(card.getByText(fill(copy.sexQuestion, { name: 'Asha' }))).toBeTruthy();
    expect(card.getByText(copy.sexQuestionWhy)).toBeTruthy();
    await act(async () => {
      await fireEvent.press(card.getByRole('button', { name: copy.profileSexFemale }));
    });

    expect((await store.getProfile('asha'))?.sex).toBe('female');
    expect(screen.queryByTestId('sex-question')).toBeNull();
    expect(await store.getChart('asha')).not.toBeNull();
  });

  it('never asks a profile that has a sex', async () => {
    await settled();
    await store.saveProfile(profile(), CHART, VERSIONS);
    await show();
    await screen.findByRole('header', { name: 'Good afternoon, Asha' });
    expect(screen.queryByTestId('sex-question')).toBeNull();
  });
});

it('keeps the profile initial inside its circle at large text sizes', async () => {
  await settled();
  await store.saveProfile(profile(), CHART, VERSIONS);
  await show();
  const choose = await screen.findByRole('button', { name: copy.greetingChoose });
  expect(within(choose).getByText('A').props.maxFontSizeMultiplier).toBe(1.3);
});

it('calls the button that fetches again Refresh, the same word on every tab', () => {
  expect(copy.refresh).toBe('Refresh');
  expect('todayRetry' in copy).toBe(false);
});
