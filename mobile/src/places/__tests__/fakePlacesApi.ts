import statesFixture from '../../api/__fixtures__/states.json';
import type { ApiClient, LocatedRecord, SearchRequest, SearchResult } from '../../api/client';
import type { ApiResult, Versions } from '../../api/failures';
import type { components } from '../../api/generated/contract';

type CandidateRecord = components['schemas']['CandidateRecord'];

export const VERSIONS = statesFixture.body.versions as Versions;
export const STATES = statesFixture.body.result as { code: string; name: string }[];

export function candidate(changes: Partial<CandidateRecord> = {}): CandidateRecord {
  return {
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
    ...changes,
  };
}

export function page(count: number, total: number, from = 0): ApiResult<SearchResult> {
  const candidates = Array.from({ length: count }, (_, index) =>
    candidate({ id: from + index, name: `Town ${from + index}` }),
  );
  return { ok: true, data: { candidates, total }, versions: VERSIONS };
}

export interface FakePlacesApi extends ApiClient {
  searchCalls: SearchRequest[];
  locateCalls: [number, number][];
  townCalls: { country: string; state: string; district: string; offset: number }[];
}

export interface FakePlacesOptions {
  /** Answers `searchPlaces`; the request is handed over so it can be read. */
  search?: (request: SearchRequest) => Promise<ApiResult<SearchResult>>;
  locate?: ApiResult<LocatedRecord>;
  /** Left out, one state: Karnataka, as the fixture has it. */
  states?: { code: string; name: string }[];
  /** Answers `states` outright, failure included, in place of the list. */
  statesResult?: ApiResult<{ code: string; name: string }[]>;
  /** Left out, the two districts of the test fixture. */
  districts?: string[];
  /** Answers `districts` outright, failure included, in place of the list. */
  districtsResult?: ApiResult<string[]>;
  towns?: ApiResult<SearchResult>;
  /** Answers each `towns` call, so paging can be followed. */
  townsFor?: (offset: number) => ApiResult<SearchResult>;
}

const LOCATED: ApiResult<LocatedRecord> = {
  ok: true,
  data: { elevation_assumed: true, elevation_m: 0, timezone: 'Asia/Kolkata' },
  versions: VERSIONS,
};

export function fakePlacesApi(options: FakePlacesOptions = {}): FakePlacesApi {
  const searchCalls: SearchRequest[] = [];
  const locateCalls: [number, number][] = [];
  const townCalls: FakePlacesApi['townCalls'] = [];
  const unanswered = (name: string) => () => Promise.reject(new Error(`${name} not expected`));
  return {
    searchCalls,
    locateCalls,
    townCalls,
    states: async () =>
      options.statesResult ?? { ok: true, data: options.states ?? STATES, versions: VERSIONS },
    districts: async () =>
      options.districtsResult ?? {
        ok: true,
        data: options.districts ?? ['Belagavi', 'Dharwad'],
        versions: VERSIONS,
      },
    towns(country, state, district, offset = 0) {
      townCalls.push({ country, state, district, offset });
      if (options.townsFor) return Promise.resolve(options.townsFor(offset));
      return Promise.resolve(
        options.towns ?? { ok: true, data: { candidates: [candidate()], total: 1 }, versions: VERSIONS },
      );
    },
    searchPlaces(request) {
      searchCalls.push(request);
      return options.search ? options.search(request) : Promise.resolve(page(0, 0));
    },
    locate(latitude, longitude) {
      locateCalls.push([latitude, longitude]);
      return Promise.resolve(options.locate ?? LOCATED);
    },
    chart: unanswered('chart'),
    timing: unanswered('timing'),
    panchanga: unanswered('panchanga'),
    forecast: unanswered('forecast'),
    dasha: unanswered('dasha'),
    compatibility: unanswered('compatibility'),
  };
}
