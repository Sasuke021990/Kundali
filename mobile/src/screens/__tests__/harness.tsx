import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import chartFixture from '../../api/__fixtures__/chart.json';
import statesFixture from '../../api/__fixtures__/states.json';
import type {
  ApiClient,
  ChartRequest,
  CompatibilityResult,
  DashaResult,
  ForecastResult,
  LocatedRecord,
  NatalChartResult,
  SearchResult,
} from '../../api/client';
import type { ApiResult, Versions } from '../../api/failures';
import type { components } from '../../api/generated/contract';
import { ServicesProvider } from '../../services';
import { migrate } from '../../store/migrations';
import { createStore, type Store } from '../../store/store';
import { nodeDb } from '../../store/__tests__/nodeDb';
import { ThemeProvider } from '../../theme/ThemeProvider';

type CandidateRecord = components['schemas']['CandidateRecord'];

export const CHART = chartFixture.body.result as unknown as NatalChartResult;
export const VERSIONS = chartFixture.body.versions as Versions;
export const STATES = statesFixture.body.result as { code: string; name: string }[];

export const HUBLI: CandidateRecord = {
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
};

export const HUBLI_PLACE = {
  name: 'Hubli, Dharwad, Karnataka, India',
  latitude: 15.3647,
  longitude: 75.124,
  elevationM: 650,
  timezone: 'Asia/Kolkata',
};

export function refused(code: string, details: Record<string, unknown> = {}) {
  return { ok: false as const, failure: { kind: 'api' as const, status: 400, code, details } };
}

export interface ScreenApi extends ApiClient {
  chartCalls: ChartRequest[];
}

/**
 * An ApiClient that answers chart from a queue and always finds Hubli.
 *
 * The forecast and the dasha cycle both answer offline by default. The Areas
 * section and the Future tab ask for them on mount, and a screen test that has
 * not set one up is testing what the app does with nothing cached.
 */
export function screenApi(
  chartAnswers: ApiResult<NatalChartResult>[] = [{ ok: true, data: CHART, versions: VERSIONS }],
  forecastAnswer: ApiResult<ForecastResult> = { ok: false, failure: { kind: 'offline' } },
  dashaAnswer: ApiResult<DashaResult> = { ok: false, failure: { kind: 'offline' } },
  matchAnswer: ApiResult<CompatibilityResult> = { ok: false, failure: { kind: 'offline' } },
): ScreenApi {
  const chartCalls: ChartRequest[] = [];
  const located: ApiResult<LocatedRecord> = {
    ok: true,
    data: { elevation_assumed: true, elevation_m: 0, timezone: 'Asia/Kolkata' },
    versions: VERSIONS,
  };
  const found: ApiResult<SearchResult> = {
    ok: true,
    data: { candidates: [HUBLI], total: 1 },
    versions: VERSIONS,
  };
  return {
    chartCalls,
    // No states, so the picker offers its town field rather than the
    // country-state-district cascade. These are form tests - validation,
    // offsets, saving - and they reach a place by typing; how the cascade
    // itself behaves is covered in the picker's own tests.
    states: async () => ({ ok: true, data: [], versions: VERSIONS }),
    searchPlaces: async () => found,
    locate: async () => located,
    chart: async (request) => {
      chartCalls.push(request);
      return chartAnswers[Math.min(chartCalls.length - 1, chartAnswers.length - 1)];
    },
    timing: async () => {
      throw new Error('timing not expected');
    },
    panchanga: async () => {
      throw new Error('panchanga not expected');
    },
    forecast: async () => forecastAnswer,
    dasha: async () => dashaAnswer,
    compatibility: async () => matchAnswer,
    districts: async () => ({ ok: true, data: ['Dharwad'], versions: VERSIONS }),
    towns: async () => ({ ok: true, data: { candidates: [], total: 0 }, versions: VERSIONS }),
  };
}

export async function freshStore(): Promise<Store & { close(): void }> {
  const db = nodeDb();
  await migrate(db);
  return Object.assign(createStore(db), { close: () => db.close() });
}

export async function renderScreen(ui: React.ReactElement, api: ApiClient, store: Store) {
  return render(
    <ThemeProvider>
      <ServicesProvider api={api} store={store}>
        {ui}
      </ServicesProvider>
    </ThemeProvider>,
  );
}

/** Lets debounced work run and its answer arrive. */
export async function settle(ms = 300) {
  await act(async () => {
    jest.advanceTimersByTime(ms);
  });
}

/** Chooses a value on one of the OS pickers, as the reader would. */
export async function pick(fieldLabel: string, testID: string, value: Date) {
  await fireEvent.press(screen.getByLabelText(fieldLabel));
  const picker = screen.getByTestId(testID);
  await act(async () => {
    (picker.props as { onChange(event: unknown, value: Date): void }).onChange(
      { type: 'set' },
      value,
    );
  });
}

/**
 * Cancels one of the OS pickers. Android hands `onChange` the value the picker
 * opened with, not `undefined`, so a dismissal looks exactly like a choice
 * unless the event type is read.
 */
export async function cancelPicker(fieldLabel: string, testID: string) {
  await fireEvent.press(screen.getByLabelText(fieldLabel));
  const picker = screen.getByTestId(testID);
  await act(async () => {
    (picker.props as { onChange(event: unknown, value: Date): void }).onChange(
      { type: 'dismissed' },
      new Date(2000, 0, 1),
    );
  });
}
