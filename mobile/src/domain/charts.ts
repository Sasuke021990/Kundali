import type { ApiClient, NatalChartResult } from '../api/client';
import type { ApiResult, Failure, Versions } from '../api/failures';
import { chartKey, type Profile, type Store } from '../store/store';
import { chartRequest } from './birth';

type Planets = NatalChartResult['planets'];
type PlanetName = keyof Planets;
type Placement = Planets[PlanetName];

const VERSION_KEYS = ['api', 'engine', 'ephemeris', 'tzdata'] as const;

/** The placement facts a reader would notice. Degrees move every release. */
const PLACEMENT_FIELDS = [
  'sign',
  'house',
  'nakshatra',
  'pada',
  'is_retrograde',
  'is_combust',
] as const satisfies readonly (keyof Placement)[];

/** True when the saved result was worked out under different machinery. */
export function isStale(saved: Versions, current: Versions): boolean {
  return VERSION_KEYS.some((key) => saved[key] !== current[key]);
}

/** True when a recalculated chart says something different about a position. */
export function chartDiffers(a: NatalChartResult, b: NatalChartResult): boolean {
  if (a.metadata.utc_datetime !== b.metadata.utc_datetime) return true;
  if (
    a.lagna.sign !== b.lagna.sign ||
    a.lagna.nakshatra !== b.lagna.nakshatra ||
    a.lagna.pada !== b.lagna.pada
  ) {
    return true;
  }
  const names = Object.keys(a.planets) as PlanetName[];
  return names.some((name) =>
    PLACEMENT_FIELDS.some((field) => a.planets[name][field] !== b.planets[name][field]),
  );
}

/**
 * Works the chart out again and stores it. When the positions themselves
 * changed, everything cached from the old chart goes too; when only the
 * arithmetic moved, the cache is still good.
 */
export async function refreshChart(
  api: ApiClient,
  store: Store,
  profile: Profile,
): Promise<{ kind: 'updated'; changed: boolean } | { kind: 'kept'; failure: Failure }> {
  const result = await api.chart(chartRequest(profile));
  if (!result.ok) return { kind: 'kept', failure: result.failure };
  const saved = await store.getChart(profile.id);
  const changed = saved === null || chartDiffers(saved.value, result.data);
  if (changed) {
    await store.saveProfile(profile, result.data, result.versions);
  } else {
    await store.putResult(chartKey(profile.id), result.data, result.versions, profile.id);
  }
  return { kind: 'updated', changed };
}

/**
 * Runs `call` with the profile's saved chart. If the server says the chart is
 * no longer one it accepts, the chart is rebuilt once and the call repeated.
 */
export async function withSavedChart<T>(
  api: ApiClient,
  store: Store,
  profile: Profile,
  call: (chart: NatalChartResult) => Promise<ApiResult<T>>,
): Promise<ApiResult<T>> {
  const chart = await chartFor(api, store, profile);
  if (!chart.ok) return chart;

  const first = await call(chart.data);
  if (first.ok) return first;
  if (!(first.failure.kind === 'api' && first.failure.code === 'INVALID_CHART')) return first;

  const rebuilt = await refreshChart(api, store, profile);
  if (rebuilt.kind === 'kept') return { ok: false, failure: rebuilt.failure };
  const fresh = await store.getChart(profile.id);
  if (!fresh) return first;
  return call(fresh.value);
}

async function chartFor(
  api: ApiClient,
  store: Store,
  profile: Profile,
): Promise<ApiResult<NatalChartResult>> {
  const saved = await store.getChart(profile.id);
  if (saved) return { ok: true, data: saved.value, versions: saved.versions };
  const built = await refreshChart(api, store, profile);
  if (built.kind === 'kept') return { ok: false, failure: built.failure };
  const stored = await store.getChart(profile.id);
  if (!stored) return { ok: false, failure: { kind: 'invalid-response' } };
  return { ok: true, data: stored.value, versions: stored.versions };
}
