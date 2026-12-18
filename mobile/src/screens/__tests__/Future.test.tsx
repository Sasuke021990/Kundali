import { fireEvent, screen, within } from '@testing-library/react-native';

import dashaFixture from '../../api/__fixtures__/dasha.json';
import forecastFixture from '../../api/__fixtures__/forecast.json';
import type { DashaResult, ForecastResult } from '../../api/client';
import type { ApiResult } from '../../api/failures';
import { copy } from '../../copy';
import type { Profile } from '../../store/store';
import { FutureScreen } from '../FutureScreen';
import { CHART, freshStore, HUBLI_PLACE, renderScreen, screenApi, settle, VERSIONS } from './harness';

const DASHA = dashaFixture.body.result as unknown as DashaResult;
const FORECAST = forecastFixture.body.result as unknown as ForecastResult;

const OFFLINE = { ok: false, failure: { kind: 'offline' } } as const;
const dashaOk: ApiResult<DashaResult> = { ok: true, data: DASHA, versions: VERSIONS };
const forecastOk: ApiResult<ForecastResult> = { ok: true, data: FORECAST, versions: VERSIONS };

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

let store: Awaited<ReturnType<typeof freshStore>>;

beforeEach(async () => {
  store = await freshStore();
});

afterEach(() => {
  store.close();
});

async function openFuture(
  answers: { dasha?: ApiResult<DashaResult>; forecast?: ApiResult<ForecastResult> } = {},
) {
  await store.saveProfile(ASHA, CHART, VERSIONS);
  await renderScreen(
    <FutureScreen />,
    screenApi(
      [{ ok: false, failure: { kind: 'offline' } }],
      answers.forecast ?? forecastOk,
      answers.dasha ?? dashaOk,
    ),
    store,
  );
  await settle();
}

it('shows four cards, in order, for a saved profile', async () => {
  await openFuture();
  const names = screen
    .getAllByRole('header')
    .map((node) => node.props.accessibilityLabel ?? node.props.children)
    .filter((name) =>
      [
        copy.futureSummaryName,
        copy.futureDaysName,
        copy.futureDayName,
        copy.futureChaptersName,
        copy.futureShaniName,
      ].includes(name),
    );
  // The selected day is not a card on the page: it opens over it, on a tap.
  expect(names).toEqual([
    copy.futureChaptersName,
    copy.futureSummaryName,
    copy.futureDaysName,
    copy.futureShaniName,
  ]);
});

it('no longer shows the old timeline, dates list or Saturn panel', async () => {
  await openFuture();
  for (const id of ['dasha-timeline', 'notable-dates', 'saturn-cycles']) {
    expect(screen.queryByTestId(id)).toBeNull();
  }
});

describe('on 18 December 2026', () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ['setImmediate', 'queueMicrotask', 'nextTick'] });
    jest.setSystemTime(new Date('2026-12-18T12:00:00+05:30'));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('opens today on a tap, and reads where it leans against the saved chart', async () => {
    await openFuture();
    await fireEvent.press(screen.getByLabelText('18 December 2026, a mixed day, today'));
    const card = within(screen.getByTestId('day-card'));
    expect(card.getByText('Friday, 18 December 2026')).toBeTruthy();
    // Chandra is in the first house that day: the self, which Life finds this
    // chart mostly good for. Without the saved chart the line names only the house.
    expect(card.getByText(/Its attention leans towards the self, an area this chart mostly supports\.$/)).toBeTruthy();
  });

  it('counts the days left in the forecast from today', async () => {
    await openFuture();
    expect(within(screen.getByTestId('summary-days')).getByText(/ of 3$/)).toBeTruthy();
  });
});

it('names whose future this is', async () => {
  await openFuture();
  expect(screen.getByText('Asha')).toBeTruthy();
});

it('still shows the chapters when no forecast is cached', async () => {
  await openFuture({ forecast: OFFLINE });
  expect(screen.getByTestId('life-chapters')).toBeTruthy();
  expect(screen.queryByTestId('future-summary')).toBeNull();
  expect(screen.getByText(copy.futureNoForecast)).toBeTruthy();
  expect(screen.queryByTestId('days-ahead')).toBeNull();
  expect(screen.queryByTestId('shani-card')).toBeNull();
});

it('still shows the forecast cards when the cycle cannot be fetched', async () => {
  await openFuture({ dasha: OFFLINE });
  expect(screen.getByTestId('days-ahead')).toBeTruthy();
  expect(screen.getByTestId('shani-card')).toBeTruthy();
  expect(screen.getByTestId('summary-sade-sati')).toBeTruthy();
  expect(screen.getByText(copy.futureNoCycle)).toBeTruthy();
  expect(screen.queryByTestId('life-chapters')).toBeNull();
});

it('says what it needs when nothing at all is cached', async () => {
  await openFuture({ dasha: OFFLINE, forecast: OFFLINE });
  expect(screen.getByText(copy.futureNoCycle)).toBeTruthy();
  expect(screen.getByText(copy.futureNoForecast)).toBeTruthy();
});

it('asks for a profile before it can show anything', async () => {
  await renderScreen(<FutureScreen />, screenApi(), store);
  await settle();
  expect(screen.getByText(copy.futureNoProfile)).toBeTruthy();
  expect(screen.queryByTestId('life-chapters')).toBeNull();
});

it('renders no card twice when both answers arrive', async () => {
  await openFuture();
  for (const id of ['future-summary', 'days-ahead', 'life-chapters', 'shani-card']) {
    expect(screen.getAllByTestId(id)).toHaveLength(1);
  }
});

it('says it is working, not that it has nothing, while the calls are in flight', async () => {
  await store.saveProfile(ASHA, CHART, VERSIONS);
  // Both calls hang, which is what a slow connection is. Saying "none is on
  // the phone yet" here tells the reader the wrong thing for the whole wait.
  const hanging = {
    ...screenApi([{ ok: false, failure: { kind: 'offline' } }]),
    dasha: () => new Promise<never>(() => {}),
    forecast: () => new Promise<never>(() => {}),
  };
  await renderScreen(<FutureScreen />, hanging, store);
  await settle();
  expect(screen.getByText(copy.futureLoading)).toBeTruthy();
  expect(screen.queryByText(copy.futureNoCycle)).toBeNull();
  expect(screen.queryByText(copy.futureNoForecast)).toBeNull();
});

it('stops saying it is working once both answers are in', async () => {
  await openFuture();
  expect(screen.queryByText(copy.futureLoading)).toBeNull();
});

describe('after a fetch that failed', () => {
  it('offers Refresh, and a tap fetches again and shows what came back', async () => {
    await store.saveProfile(ASHA, CHART, VERSIONS);
    let tries = 0;
    const api = {
      ...screenApi([OFFLINE]),
      dasha: async () => (tries > 0 ? dashaOk : OFFLINE),
      forecast: async () => (tries > 0 ? forecastOk : OFFLINE),
    };
    await renderScreen(<FutureScreen />, api, store);
    await settle();
    expect(screen.getByText(copy.futureNoCycle)).toBeTruthy();
    expect(screen.getByText(copy.futureNoForecast)).toBeTruthy();
    // One button for both, not one under each message.
    expect(screen.getAllByRole('button', { name: copy.refresh })).toHaveLength(1);

    tries = 1;
    await fireEvent.press(screen.getByRole('button', { name: copy.refresh }));
    await settle();
    expect(screen.getByTestId('life-chapters')).toBeTruthy();
    expect(screen.getByTestId('days-ahead')).toBeTruthy();
    expect(screen.queryByRole('button', { name: copy.refresh })).toBeNull();
  });

  it('says what to tap, and does not promise a fetch that will not happen', () => {
    for (const line of [copy.futureNoCycle, copy.futureNoForecast]) {
      expect(line).toMatch(/Tap Refresh/);
      expect(line).not.toMatch(/Open this tab/);
      expect(line).not.toMatch(/\byour\b/i);
    }
  });

  it('offers no Refresh while the calls are still in flight', async () => {
    await store.saveProfile(ASHA, CHART, VERSIONS);
    const hanging = {
      ...screenApi([OFFLINE]),
      dasha: () => new Promise<never>(() => {}),
      forecast: () => new Promise<never>(() => {}),
    };
    await renderScreen(<FutureScreen />, hanging, store);
    await settle();
    expect(screen.queryByRole('button', { name: copy.refresh })).toBeNull();
  });
});
