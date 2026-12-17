import { copy, fill, GRAHA } from '../copy';
import { HOUSE_TOPIC } from '../copy/birth';
import {
  BAND_PLAN,
  CHANDRASHTAMA_PLAN,
  LEAN_AREA,
  OUTSHONE_PLAN,
  TARA_GLOSS,
  TARA_NAME,
  TARA_PLAN,
  type PlanItems,
} from '../copy/future';
import type { FutureDay, FutureMark } from './futureDay';
import { AREAS, type AreaId } from './rules/areas';
import type { AreaBand, AreaVerdict } from './rules/verdict';

/** At most this many items in each of the three lists. */
const MOST = 3;

export interface DayLean {
  house: number;
  /** Reading's verdict for the area this house belongs to, or null for a house it does not read. */
  band: AreaBand | null;
  area: AreaId | null;
}

export interface DayPlan {
  /** Which marks made the verdict, as one sentence. */
  why: string;
  /** How much they weigh. Null on an ordinary day, which has nothing to weigh. */
  weight: string | null;
  /** Where the day's attention leans. Null without a house to lean on. */
  lean: string | null;
  good: string[];
  later: string[];
  helps: string[];
}

/**
 * The area whose main house Chandra passes, with Reading's verdict on it.
 * Only main houses count: a folded house is Reading's support for an area,
 * not the area itself, and the fifth, ninth and twelfth belong to none.
 */
export function leanFor(
  house: number,
  verdicts: readonly Pick<AreaVerdict, 'area' | 'band'>[] | null,
): DayLean {
  const area = (Object.keys(AREAS) as AreaId[]).find((id) =>
    (AREAS[id].primary as readonly number[]).includes(house),
  );
  const verdict = area ? verdicts?.find((v) => v.area === area) : undefined;
  return { house, band: verdict?.band ?? null, area: verdict ? area! : null };
}

/**
 * A day as something to plan around: why it reads as it does, and what it
 * suits. Each list starts from the verdict's own items, then each mark adds
 * its own, in the ladder's order, without repeats and at most three.
 */
export function planDay(day: FutureDay, lean: DayLean | null): DayPlan {
  const sources: PlanItems[] = [BAND_PLAN[day.band]];
  if (day.marks.some((mark) => mark.kind === 'chandrashtama')) sources.push(CHANDRASHTAMA_PLAN);
  sources.push(TARA_PLAN[day.tara]);
  for (const mark of day.marks) {
    if (mark.kind === 'outshone') sources.push(OUTSHONE_PLAN[mark.planet]);
  }
  const gather = (pick: (items: PlanItems) => readonly string[]) =>
    [...new Set(sources.flatMap(pick))].slice(0, MOST);

  return {
    why: whyOf(day),
    weight: WEIGHT[day.band],
    lean: lean ? leanLine(lean) : null,
    good: gather((items) => items.good),
    later: gather((items) => items.later),
    helps: gather((items) => items.helps),
  };
}

const WEIGHT: Record<FutureDay['band'], string | null> = {
  good: copy.futureWeightGood,
  mixed: copy.futureWeightMixed,
  'avoid-deciding': copy.futureWeightAvoid,
  ordinary: null,
};

const BAND_WORDS: Record<Exclude<FutureDay['band'], 'ordinary'>, string> = {
  good: copy.futureWhyGoodBand,
  mixed: copy.futureWhyMixedBand,
  'avoid-deciding': copy.futureWhyAvoidBand,
};

export function markPhrase(mark: FutureMark): string {
  if (mark.kind === 'chandrashtama') return copy.futureMarkChandrashtama;
  if (mark.kind === 'tara') {
    return fill(copy.futureMarkTara, { gloss: TARA_GLOSS[mark.tara], name: TARA_NAME[mark.tara] });
  }
  return fill(copy.futureMarkOutshone, { planet: GRAHA[mark.planet] });
}

function whyOf(day: FutureDay): string {
  if (day.band === 'ordinary' || day.marks.length === 0) return copy.futureWhyOrdinary;
  const phrases = day.marks.map(markPhrase);
  const sentence = fill(phrases.length === 1 ? copy.futureWhyOne : copy.futureWhyMany, {
    marks: listOf(phrases),
    band: BAND_WORDS[day.band],
  });
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

/** `a` · `a and b` · `a, b, and c`. */
export function listOf(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  if (items.length === 2) return `${items[0]} ${copy.and} ${items[1]}`;
  return fill(copy.readingListLast, {
    rest: items.slice(0, -1).join(copy.readingListBreak),
    last: items[items.length - 1]!,
  });
}

function leanLine(lean: DayLean): string | null {
  const topic = HOUSE_TOPIC[lean.house];
  if (!topic) return null;
  return lean.band
    ? fill(copy.futureLeanArea, { topic, phrase: LEAN_AREA[lean.band] })
    : fill(copy.futureLeanPlain, { topic });
}
