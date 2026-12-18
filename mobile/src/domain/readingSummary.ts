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
  /**
   * False while Today has saved no timing answer: no period is known, so the
   * active line says it waits on Today rather than going missing. Default true.
   */
  timed?: boolean;
}

/**
 * One labelled row: a band and the areas in it, each by its name on a line of
 * its own, or the one sentence on what is active now.
 */
export interface SummaryRow {
  key: AreaBand | 'live';
  label: string;
  lines: string[];
}

/**
 * Each area by its card's own name. A run of names joined by commas read as
 * one long list, since most of the names have an "and" of their own.
 */
const AREA_TITLE: Record<AreaId, string> = {
  self: copy.areaSelf,
  money: copy.areaMoney,
  home: copy.areaHome,
  career: copy.areaCareer,
  partnership: copy.areaPartnership,
  health: copy.areaHealth,
};

/** The bands from the clearest support to the least said, which is the order they are told in. */
const BAND_ORDER: readonly AreaBand[] = ['strong', 'favourable', 'divided', 'strain', 'quiet'];

const BAND_LABEL: Record<AreaBand, string> = {
  strong: copy.readingRowStrong,
  favourable: copy.readingRowFavourable,
  divided: copy.readingRowDivided,
  strain: copy.readingRowStrain,
  quiet: copy.readingRowQuiet,
};

/**
 * The whole reading as short labelled lines: each band once, with the areas
 * that fell in it, then the period and sub-period running and the areas each
 * works through.
 *
 * Labelled lines and not a paragraph, as on Future: a reader looking for one
 * area finds it by its label. No line names whose chart it is - the profile
 * switcher above already does - so none says "your".
 *
 * It builds lines only from whole templates in `copy`: the area names go into
 * a slot, as a planet does. It names no rule and weighs no area against
 * another.
 */
export function summariseReading({ ranked, live, timed = true }: ReadingSummaryInput): SummaryRow[] {
  const rows: SummaryRow[] = [];
  for (const band of BAND_ORDER) {
    const areas = ranked.filter((verdict) => verdict.band === band).map((verdict) => AREA_TITLE[verdict.area]);
    if (areas.length === 0) continue;
    rows.push({ key: band, label: BAND_LABEL[band], lines: areas });
  }

  if (!timed) {
    rows.push({ key: 'live', label: copy.readingRowLive, lines: [copy.readingLiveWaiting] });
    return rows;
  }

  const main = tiedAt('now', ranked, live);
  const sub = tiedAt('this-sub-period', ranked, live);
  const text =
    main && sub
      ? fill(copy.readingLiveBoth, {
          main: GRAHA[main.planet],
          mainAreas: list(main.areas),
          sub: GRAHA[sub.planet],
          subAreas: list(sub.areas),
        })
      : main
        ? fill(copy.readingLiveMain, { planet: GRAHA[main.planet], areas: list(main.areas) })
        : sub
          ? fill(copy.readingLiveSub, { planet: GRAHA[sub.planet], areas: list(sub.areas) })
          : null;
  if (text) rows.push({ key: 'live', label: copy.readingRowLive, lines: [text] });

  return rows;
}

/** The lord running at one level and the areas it is tied to, in rank order. */
function tiedAt(
  level: LiveLord['level'],
  ranked: ReadingSummaryInput['ranked'],
  live: ReadingSummaryInput['live'],
): { planet: LiveLord['planet']; areas: AreaId[] } | null {
  const areas = ranked.map(({ area }) => area).filter((area) => live[area]?.level === level);
  const planet = areas.length > 0 ? live[areas[0]]?.planet : undefined;
  return planet ? { planet, areas } : null;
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
