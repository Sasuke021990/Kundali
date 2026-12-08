/**
 * @jest-environment node
 *
 * A smoke test against a real server, skipped unless JYOTISH_SMOKE_URL names
 * one. It proves the generated types, the validators and the client agree with
 * what the server actually sends — which no fixture can.
 *
 *   cd mobile
 *   $env:JYOTISH_SMOKE_URL = "http://127.0.0.1:8800"; npm test -- live
 */

import { createApiClient, type ApiClient, type HttpFetch, type NatalChartResult } from '../client';
import { memoryTokens } from './harness';

interface ServerResponse {
  statusCode?: number;
  headers: Record<string, string | string[] | undefined>;
  setEncoding(encoding: string): void;
  on(event: string, listener: (chunk: string) => void): void;
}

interface ClientRequest {
  on(event: string, listener: (error: Error) => void): void;
  destroy(error?: Error): void;
  write(body: string): void;
  end(): void;
}

type HttpModule = {
  request(
    url: string,
    options: { method: string; headers: Record<string, string> },
    answer: (response: ServerResponse) => void,
  ): ClientRequest;
};

/**
 * A real HTTP transport. The test suite replaces the global `fetch` with React
 * Native's, which has no network under Node, so this reaches node:http past
 * Jest's module resolver — the same trick the store tests use for node:sqlite.
 */
const nodeFetch: HttpFetch = (url, init) =>
  new Promise((resolve, reject) => {
    const builtin = (
      process as unknown as { getBuiltinModule(name: string): HttpModule }
    ).getBuiltinModule(url.startsWith('https:') ? 'node:https' : 'node:http');

    const call = builtin.request(url, { method: init.method, headers: init.headers }, (answer) => {
      let body = '';
      answer.setEncoding('utf8');
      answer.on('data', (chunk) => {
        body += chunk;
      });
      answer.on('end', () => {
        resolve({
          status: answer.statusCode ?? 0,
          headers: {
            get: (name) => {
              const value = answer.headers[name.toLowerCase()];
              return Array.isArray(value) ? value.join(', ') : (value ?? null);
            },
          },
          text: async () => body,
        });
      });
    });

    call.on('error', reject);
    init.signal.addEventListener('abort', () => {
      const aborted = new Error('Aborted');
      aborted.name = 'AbortError';
      call.destroy(aborted);
    });
    if (init.body !== undefined) call.write(init.body);
    call.end();
  });

const BASE = process.env.JYOTISH_SMOKE_URL;
const live = BASE ? describe : describe.skip;

/** The engine loads an ephemeris on the first call, so these are not quick. */
const PATIENCE = 60000;

const HUBLI = { latitude: 15.3647, longitude: 75.124, timezone: 'Asia/Kolkata' };

live('a real server', () => {
  let api: ApiClient;
  let chart: NatalChartResult | null = null;

  beforeAll(() => {
    api = createApiClient({
      baseUrl: BASE ?? '',
      appVersion: '0.1.0',
      fetch: nodeFetch,
      tokens: memoryTokens(),
      timeoutMs: PATIENCE,
    });
  });

  it(
    'lists the states of a country',
    async () => {
      const answer = await api.states('IN');
      expect(answer.ok).toBe(true);
      if (answer.ok) expect(answer.data.length).toBeGreaterThan(0);
    },
    PATIENCE,
  );

  it(
    'finds a town by name',
    async () => {
      const answer = await api.searchPlaces({ country: 'IN', query: 'hubli' });
      expect(answer.ok).toBe(true);
      if (answer.ok) expect(answer.data.candidates.length).toBeGreaterThan(0);
    },
    PATIENCE,
  );

  it(
    'says what zone a pair of coordinates is in',
    async () => {
      const answer = await api.locate(HUBLI.latitude, HUBLI.longitude);
      expect(answer.ok).toBe(true);
      if (answer.ok) expect(answer.data.timezone).toBe(HUBLI.timezone);
    },
    PATIENCE,
  );

  it(
    'works out a chart',
    async () => {
      const answer = await api.chart({ dob: '1990-04-02', tob: '06:30', ...HUBLI });
      expect(answer.ok).toBe(true);
      if (answer.ok) chart = answer.data;
    },
    PATIENCE,
  );

  it(
    'works out the timing for that chart',
    async () => {
      expect(chart).not.toBeNull();
      const answer = await api.timing({
        natal_chart: chart as NatalChartResult,
        target_date: '2026-12-07',
        target_time: '12:00',
      });
      expect(answer.ok).toBe(true);
      if (answer.ok) expect(answer.data.active_dasha.active_period_string).toBeTruthy();
    },
    PATIENCE,
  );

  it(
    'works out the panchanga for a place and a moment',
    async () => {
      const answer = await api.panchanga({
        date: '2026-12-07',
        at_time: '12:00:00',
        ...HUBLI,
      });
      expect(answer.ok).toBe(true);
      if (answer.ok) expect(answer.data.daily_panchanga?.solar_day.sunrise).toBeTruthy();
    },
    PATIENCE,
  );
});
