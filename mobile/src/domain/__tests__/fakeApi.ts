import chartFixture from '../../api/__fixtures__/chart.json';
import type { ApiClient, ChartRequest, NatalChartResult } from '../../api/client';
import type { ApiResult, Failure, Versions } from '../../api/failures';

export const CHART = chartFixture.body.result as unknown as NatalChartResult;
export const VERSIONS = chartFixture.body.versions as Versions;

export function chartAnswer(data: NatalChartResult): ApiResult<NatalChartResult> {
  return { ok: true, data, versions: VERSIONS };
}

export function refused(
  code: string,
  details: Record<string, unknown> = {},
): ApiResult<NatalChartResult> {
  return { ok: false, failure: { kind: 'api', status: 400, code, details } };
}

export function broke(failure: Failure): ApiResult<NatalChartResult> {
  return { ok: false, failure };
}

export interface FakeApi extends ApiClient {
  /** Every chart request made, in order. */
  chartCalls: ChartRequest[];
}

/** An `ApiClient` that answers `chart` from a queue; the last answer repeats. */
export function fakeApi(answers: ApiResult<NatalChartResult>[]): FakeApi {
  const chartCalls: ChartRequest[] = [];
  const unanswered = (name: string) => () => Promise.reject(new Error(`${name} not expected`));
  return {
    chartCalls,
    chart(request) {
      chartCalls.push(request);
      return Promise.resolve(answers[Math.min(chartCalls.length - 1, answers.length - 1)]);
    },
    states: unanswered('states'),
    searchPlaces: unanswered('searchPlaces'),
    locate: unanswered('locate'),
    timing: unanswered('timing'),
    panchanga: unanswered('panchanga'),
    forecast: unanswered('forecast'),
    dasha: unanswered('dasha'),
    compatibility: unanswered('compatibility'),
    districts: unanswered('districts'),
    towns: unanswered('towns'),
  };
}

/** The same chart with one planet moved into the next sign. */
export function withMovedPlanet(chart: NatalChartResult): NatalChartResult {
  return {
    ...chart,
    planets: { ...chart.planets, Moon: { ...chart.planets.Moon, sign: 'Leo', house: 6 } },
  };
}

/** The same chart recalculated under a slightly different ayanamsha. */
export function withNudgedAyanamsha(chart: NatalChartResult): NatalChartResult {
  return {
    ...chart,
    metadata: {
      ...chart.metadata,
      ayanamsa: { ...chart.metadata.ayanamsa, value_deg: chart.metadata.ayanamsa.value_deg + 1e-6 },
    },
  };
}
