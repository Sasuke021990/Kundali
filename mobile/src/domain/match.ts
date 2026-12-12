import type { CompatibilityRequest, CompatibilityResult } from '../api/client';
import type { ApiResult } from '../api/failures';
import type { Profile, Store } from '../store/store';

export interface MatchDeps {
  api: {
    compatibility(request: CompatibilityRequest): Promise<ApiResult<CompatibilityResult>>;
  };
  store: Store;
}

/**
 * Where one comparison is kept: `match:<groom>:<bride>`.
 *
 * Ordered, not a sorted pair. `compatibility.py:374` says why: "Varna and Gana
 * are not symmetric: swapping the two charts can change the score." A key built
 * from the two ids sorted would serve one role order's answer for the other,
 * silently, and the two can differ by up to three of the thirty-six points. So
 * the role order is part of what is being asked, and part of where it is kept.
 *
 * No date in the key. A score for two fixed births never changes, so there is
 * only ever one answer to keep and nothing to expire.
 */
export function cacheKey(groomId: string, brideId: string): string {
  return `match:${groomId}:${brideId}`;
}

/**
 * The score for these two, in these roles, or null.
 *
 * Null covers the three cases a reader can reach and the tab has to word: the
 * same profile in both roles, which the design forbids and the server would
 * happily score; a chart that is not on the phone, where no request can be
 * built at all; and nothing saved with the call failing.
 */
export async function loadMatch(
  deps: MatchDeps,
  groom: Profile,
  bride: Profile,
): Promise<CompatibilityResult | null> {
  const { api, store } = deps;
  if (groom.id === bride.id) return null;

  const key = cacheKey(groom.id, bride.id);
  const [saved] = await store.listResults<CompatibilityResult>(key);
  if (saved) return saved.value;

  const [groomChart, brideChart] = await Promise.all([
    store.getChart(groom.id),
    store.getChart(bride.id),
  ]);
  if (!groomChart || !brideChart) return null;

  const answer = await api.compatibility({
    person1_chart: groomChart.value,
    person2_chart: brideChart.value,
  });
  if (!answer.ok) return null;

  await store.putResult(key, answer.data, answer.versions, groom.id);
  return answer.data;
}

/**
 * Whether something is outstanding that the total does not settle.
 *
 * `compatibility.py:374` is explicit: "A high guna total does not erase an
 * uncancelled Manglik mismatch or an active Nadi dosha." So a reader who only
 * reads the score has to be told when one of those stands.
 *
 * The Mars half reads the server's own `is_compatible`, which is
 * `male.is_manglik == female.is_manglik` (`:526`), rather than asking whether
 * either person is Manglik. The difference matters: when both are, the
 * tradition treats the question as settled between them - which is what the
 * engine means by `is_mutually_cancelled`, literally `both_manglik` (`:541`) -
 * and only a one-sided reading is the mismatch the docstring warns about.
 */
export function standingConcerns(result: CompatibilityResult): boolean {
  const flags = result.synastry_flags;
  return (
    flags.active_nadi_dosha ||
    flags.active_bhakoot_dosha ||
    flags.active_gana_dosha ||
    !result.manglik_analysis.is_compatible
  );
}
