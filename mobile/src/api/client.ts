import type { ApiResult, Failure, Versions } from './failures';
import type { components } from './generated/contract';
import {
  Compatibility,
  Dasha,
  Districts,
  ErrorBody,
  Forecast,
  Install,
  NatalChart,
  Panchanga,
  Resolve,
  Search,
  StateList,
  Timing,
  type Validate,
} from './generated/validators';
import type { TokenStore } from './tokenStore';

type Schemas = components['schemas'];

/**
 * A field the server gives a default to is required in the generated type,
 * because an answer always carries it — but the app may leave it out of the
 * question. This relaxes exactly those fields on a request.
 */
type Sending<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type StateRecord = Schemas['StateRecord'];
export type SearchRequest = Sending<Schemas['SearchRequest'], 'offset'>;
export type SearchResult = Schemas['SearchResult'];
export type LocatedRecord = Schemas['LocatedRecord'];
export type ChartRequest = Sending<Schemas['ChartRequest'], 'place_name'>;
export type NatalChartResult = Schemas['NatalChart'];
export type TimingRequest = Sending<Schemas['TimingRequest'], 'target_time'>;
export type TimingResult = Schemas['TimingResult'];
export type DashaRequest = Sending<Schemas['DashaRequest'], 'as_of_time'>;
export type DashaResult = Schemas['DashaResult'];
export type CompatibilityRequest = Schemas['CompatibilityRequest'];
export type CompatibilityResult = Schemas['CompatibilityResult'];
export type ForecastRequest = Sending<Schemas['ForecastRequest'], 'days' | 'time'>;
export type ForecastResult = Schemas['ForecastResult'];
export type PanchangaRequest = Schemas['PanchangaRequest'];
export type PanchangaResult = Schemas['PanchangaResult'];

/**
 * The part of `fetch` this client uses. Narrower than the global so a test can
 * stand in for it; the real `fetch` is assignable to it.
 */
export interface HttpResponse {
  status: number;
  headers: { get(name: string): string | null };
  text(): Promise<string>;
}

export type HttpFetch = (
  url: string,
  init: {
    method: string;
    headers: Record<string, string>;
    body?: string;
    signal: AbortSignal;
  },
) => Promise<HttpResponse>;

export interface ApiClientDeps {
  baseUrl: string;
  appVersion: string;
  fetch: HttpFetch;
  tokens: TokenStore;
  /** How long to wait for an answer. Default 15 seconds. */
  timeoutMs?: number;
  /** Called with the version keys of every successful answer. */
  onVersions?: (versions: Versions) => void;
  /** Called when the server says this build is too old to talk to it. */
  onUpdateRequired?: () => void;
}

export interface ApiClient {
  states(country: string): Promise<ApiResult<StateRecord[]>>;
  /** The districts of one state, for the step between state and town. */
  districts(country: string, state: string): Promise<ApiResult<string[]>>;
  /** One district's places, a page at a time, with no search term. */
  towns(
    country: string,
    state: string,
    district: string,
    offset?: number,
  ): Promise<ApiResult<SearchResult>>;
  searchPlaces(request: SearchRequest): Promise<ApiResult<SearchResult>>;
  locate(latitude: number, longitude: number): Promise<ApiResult<LocatedRecord>>;
  chart(request: ChartRequest): Promise<ApiResult<NatalChartResult>>;
  timing(request: TimingRequest): Promise<ApiResult<TimingResult>>;
  dasha(request: DashaRequest): Promise<ApiResult<DashaResult>>;
  compatibility(request: CompatibilityRequest): Promise<ApiResult<CompatibilityResult>>;
  panchanga(request: PanchangaRequest): Promise<ApiResult<PanchangaResult>>;
  forecast(request: ForecastRequest): Promise<ApiResult<ForecastResult>>;
}

const DEFAULT_TIMEOUT_MS = 15000;

/** What one round trip produced: either a transport failure or a parsed answer. */
type Attempt =
  | { transport: Failure }
  | { status: number; payload: unknown; parsed: boolean; retryAfter?: number };

type Envelope = { result: unknown; versions: Versions };

const invalid: Failure = { kind: 'invalid-response' };

export function createApiClient(deps: ApiClientDeps): ApiClient {
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const inFlight = new Map<string, Promise<ApiResult<unknown>>>();
  // One install request at a time, however many callers are waiting on a token.
  let installing: Promise<string | null> | null = null;

  async function attempt(
    method: string,
    path: string,
    body: unknown,
    token: string | null,
  ): Promise<Attempt> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const headers: Record<string, string> = { 'X-App-Version': deps.appVersion };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    try {
      const response = await deps.fetch(`${deps.baseUrl}${path}`, {
        method,
        headers,
        signal: controller.signal,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      const text = await response.text();
      let payload: unknown;
      let parsed = true;
      try {
        payload = JSON.parse(text);
      } catch {
        parsed = false;
      }
      const wait = response.headers.get('Retry-After');
      return {
        status: response.status,
        payload,
        parsed,
        ...(wait && /^\d+$/.test(wait) ? { retryAfter: Number(wait) } : {}),
      };
    } catch (error) {
      // An aborted request is our own timeout; anything else is the network.
      const timedOut = (error as { name?: string } | null)?.name === 'AbortError';
      return { transport: { kind: timedOut ? 'timeout' : 'offline' } };
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * A token for the next request. `failedWith` is the token a 401 just
   * rejected: if the stored one has already moved on, another request got a
   * fresh token first and this one simply uses it.
   */
  async function obtainToken(failedWith?: string): Promise<string | null> {
    const current = await deps.tokens.get();
    if (failedWith !== undefined && current && current !== failedWith) return current;
    if (!installing) {
      installing = (async () => {
        try {
          const raw = await attempt('POST', '/v1/install', undefined, null);
          if ('transport' in raw || raw.status !== 200 || !Install(raw.payload)) return null;
          const envelope = raw.payload as Envelope;
          const token = (envelope.result as { token: string }).token;
          await deps.tokens.set(token);
          deps.onVersions?.(envelope.versions);
          return token;
        } finally {
          installing = null;
        }
      })();
    }
    return installing;
  }

  async function run<T>(
    method: string,
    path: string,
    body: unknown,
    validate: Validate,
    extract: (result: unknown) => T | undefined,
  ): Promise<ApiResult<T>> {
    let token = await deps.tokens.get();
    if (!token) token = await obtainToken();

    let retried = false;
    let reissued = false;

    for (;;) {
      const raw = await attempt(method, path, body, token);

      // A dropped connection, a timeout or a server fault is worth one retry.
      const worthRetrying = 'transport' in raw || raw.status >= 500;
      if (worthRetrying && !retried) {
        retried = true;
        continue;
      }
      if ('transport' in raw) return { ok: false, failure: raw.transport };

      if (raw.status === 401 && !reissued) {
        reissued = true;
        const fresh = await obtainToken(token ?? undefined);
        if (fresh) {
          token = fresh;
          continue;
        }
      }

      if (raw.status >= 200 && raw.status < 300) {
        if (!raw.parsed || !validate(raw.payload)) return { ok: false, failure: invalid };
        const envelope = raw.payload as Envelope;
        const data = extract(envelope.result);
        if (data === undefined) return { ok: false, failure: invalid };
        deps.onVersions?.(envelope.versions);
        return { ok: true, data, versions: envelope.versions };
      }

      if (raw.status === 426) deps.onUpdateRequired?.();
      const error =
        raw.parsed && ErrorBody(raw.payload)
          ? (raw.payload as { error: { code: string; details: Record<string, unknown> } }).error
          : null;
      return {
        ok: false,
        failure: {
          kind: 'api',
          status: raw.status,
          code: error?.code ?? 'INTERNAL',
          details: error?.details ?? {},
          ...(raw.retryAfter === undefined ? {} : { retryAfter: raw.retryAfter }),
        },
      };
    }
  }

  /** The same question asked twice while the first is still open gets one answer. */
  function send<T>(
    method: string,
    path: string,
    body: unknown,
    validate: Validate,
    extract: (result: unknown) => T | undefined,
  ): Promise<ApiResult<T>> {
    const key = `${method} ${path} ${body === undefined ? '' : JSON.stringify(body)}`;
    const open = inFlight.get(key);
    if (open) return open as Promise<ApiResult<T>>;
    const started = run(method, path, body, validate, extract).finally(() => {
      inFlight.delete(key);
    });
    inFlight.set(key, started as Promise<ApiResult<unknown>>);
    return started;
  }

  const asIs = <T,>(result: unknown) => result as T;

  return {
    states: (country) =>
      send(
        'GET',
        `/v1/places/states?country=${encodeURIComponent(country)}`,
        undefined,
        StateList,
        asIs<StateRecord[]>,
      ),
    districts: (country, state) =>
      send(
        'GET',
        `/v1/places/districts?country=${encodeURIComponent(country)}` +
          `&state=${encodeURIComponent(state)}`,
        undefined,
        Districts,
        asIs<string[]>,
      ),
    towns: (country, state, district, offset = 0) =>
      send(
        'GET',
        `/v1/places/towns?country=${encodeURIComponent(country)}` +
          `&state=${encodeURIComponent(state)}` +
          `&district=${encodeURIComponent(district)}` +
          `&offset=${offset}`,
        undefined,
        Search,
        asIs<SearchResult>,
      ),
    searchPlaces: (request) =>
      send('POST', '/v1/places/search', request, Search, asIs<SearchResult>),
    locate: (latitude, longitude) =>
      send(
        'POST',
        '/v1/place/resolve',
        { latitude, longitude },
        Resolve,
        (result) => (result as { location?: LocatedRecord | null }).location ?? undefined,
      ),
    chart: (request) => send('POST', '/v1/kundli/chart', request, NatalChart, asIs<NatalChartResult>),
    timing: (request) => send('POST', '/v1/timing', request, Timing, asIs<TimingResult>),
    dasha: (request) => send('POST', '/v1/dasha', request, Dasha, asIs<DashaResult>),
    compatibility: (request) =>
      send('POST', '/v1/compatibility', request, Compatibility, asIs<CompatibilityResult>),
    panchanga: (request) =>
      send('POST', '/v1/panchanga', request, Panchanga, asIs<PanchangaResult>),
    forecast: (request) => send('POST', '/v1/forecast', request, Forecast, asIs<ForecastResult>),
  };
}
