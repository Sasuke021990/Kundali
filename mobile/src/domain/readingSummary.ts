import { copy, fill, GRAHA } from '../copy';
import { AREA_NOUN } from '../copy/areas';
import type { AreaId } from './rules/areas';
import type { LiveLord } from './rules/markers';
import type { AreaBand } from './rules/verdict';

export interface ReadingSummaryInput {
  /** The areas in the order the tab ranks them. */
  ranked: { area: AreaId; band: AreaBand }[];
  /** The period lord tied to each area now, where one is. */
  live: Partial<Record<AreaId, LiveLord | null>>;
  /** Whose chart this is, so someone else's is not read to the reader as theirs. */
  whose: { isSelf: boolean; name: string };
}

/** The bands from the clearest support to the least said, which is the order they are told in. */
const BAND_ORDER: readonly AreaBand[] = ['strong', 'favourable', 'divided', 'strain', 'quiet'];

const BAND_SENTENCE: Record<AreaBand, string> = {
  strong: copy.readingStrong,
  favourable: copy.readingFavourable,
  divided: copy.readingDivided,
  strain: copy.readingStrain,
  quiet: copy.readingQuiet,
};

const LIVE_SENTENCE: Record<LiveLord['level'], { self: string; other: string }> = {
  now: { self: copy.readingLiveMainSelf, other: copy.readingLiveMainOther },
  'this-sub-period': { self: copy.readingLiveSubSelf, other: copy.readingLiveSubOther },
};

/**
 * The whole reading in a few sentences: each band once, with the areas that
 * fell in it, then the period running and the areas it works through.
 *
 * Like Today's summary this builds sentences at runtime, and for the same
 * reason it builds them only from whole templates in `copy`: the area names go
 * into a slot, as a planet or a date does, and the list is joined by a
 * template rather than by English written here. The cards below still carry
 * the 25 finished lines; this paragraph only says which card is which.
 *
 * It names no rule and weighs no area against another. The bands are the
 * cards' own, told in order from the clearest support to the least said.
 */
export function summariseReading({ ranked, live, whose }: ReadingSummaryInput): string {
  const sentences: string[] = [];
  for (const band of BAND_ORDER) {
    const areas = ranked.filter((verdict) => verdict.band === band).map((verdict) => verdict.area);
    if (areas.length === 0) continue;
    const chart =
      sentences.length > 0
        ? copy.readingChartAgain
        : whose.isSelf
          ? copy.readingChartSelf
          : fill(copy.readingChartOther, { name: whose.name });
    sentences.push(fill(BAND_SENTENCE[band], { chart, areas: list(areas) }));
  }

  for (const level of ['now', 'this-sub-period'] as const) {
    // One sentence per lord: a lord tied to two areas runs through both.
    const byPlanet = new Map<LiveLord['planet'], AreaId[]>();
    for (const { area } of ranked) {
      const lord = live[area];
      if (!lord || lord.level !== level) continue;
      byPlanet.set(lord.planet, [...(byPlanet.get(lord.planet) ?? []), area]);
    }
    for (const [planet, areas] of byPlanet) {
      const template = LIVE_SENTENCE[level][whose.isSelf ? 'self' : 'other'];
      sentences.push(fill(template, { name: whose.name, planet: GRAHA[planet], areas: list(areas) }));
    }
  }

  return sentences.join(' ');
}

/**
 * "a", "a, and b", "a, b, and c". The comma before the last "and" is kept
 * even for two: the area names carry their own "and", and "home and family
 * and partnership" cannot be told apart from three areas.
 */
function list(areas: AreaId[]): string {
  const names = areas.map((area) => AREA_NOUN[area]);
  if (names.length === 1) return names[0];
  return fill(copy.readingListLast, {
    rest: names.slice(0, -1).join(copy.readingListBreak),
    last: names[names.length - 1],
  });
}
