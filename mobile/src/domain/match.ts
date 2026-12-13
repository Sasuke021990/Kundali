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
 * Where the bride's half of a comparison is kept.
 *
 * A match depends on two births, and `results` holds one `profile_id` per row
 * (`migrations.ts:24`), which is what `saveProfile` deletes by: "Birth details
 * changed, so everything worked out from them is stale" (`store.ts:165`). One
 * row can therefore only ever be invalidated by one of the two people. So a
 * comparison is two rows - the answer under the groom, a witness under the
 * bride - and serving it needs both. Correcting either birth deletes one of
 * them, and the next read fetches again.
 *
 * Comparing timestamps instead would have rested on two writes landing in
 * different milliseconds, which is a race rather than a rule, and the engine
 * version does not move when a birth is edited so `isStale` cannot see it.
 */
function witnessKey(groomId: string, brideId: string): string {
  return `${cacheKey(groomId, brideId)}:bride`;
}

/** What the app has for these two, and why, when it has no score. */
export type MatchOutcome =
  | { kind: 'ok'; result: CompatibilityResult }
  | { kind: 'same-birth' }
  | { kind: 'no-chart'; side: 'groom' | 'bride'; name: string }
  | { kind: 'offline' };

/**
 * The score for these two, in these roles, or why there is none.
 *
 * The three reasons are kept apart rather than collapsed into one empty
 * answer, because the reader's next step differs: a chart that is not on the
 * phone needs that profile opened, and no amount of waiting for a connection
 * will produce it.
 */
export async function loadMatch(
  deps: MatchDeps,
  groom: Profile,
  bride: Profile,
): Promise<MatchOutcome> {
  const { api, store } = deps;
  if (groom.id === bride.id) return { kind: 'same-birth' };

  const key = cacheKey(groom.id, bride.id);
  const witness = witnessKey(groom.id, bride.id);
  // Exact reads, not a prefix scan: the witness key hangs off the match key,
  // so `listResults` would see the two rows as answers to the same question.
  const [saved, stillFresh] = await Promise.all([
    store.getResult<CompatibilityResult>(key),
    store.getResult<unknown>(witness),
  ]);
  if (saved && stillFresh) return { kind: 'ok', result: saved.value };

  const [groomChart, brideChart] = await Promise.all([
    store.getChart(groom.id),
    store.getChart(bride.id),
  ]);
  if (!groomChart) return { kind: 'no-chart', side: 'groom', name: groom.name };
  if (!brideChart) return { kind: 'no-chart', side: 'bride', name: bride.name };

  const answer = await api.compatibility({
    person1_chart: groomChart.value,
    person2_chart: brideChart.value,
  });
  if (!answer.ok) return { kind: 'offline' };

  await store.putResult(key, answer.data, answer.versions, groom.id);
  await store.putResult(witness, { for: key }, answer.versions, bride.id);
  return { kind: 'ok', result: answer.data };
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
