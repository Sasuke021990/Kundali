import {
  copy,
  DAY_LORD_LABEL,
  DAY_LORD_SHORT,
  fill,
  GRAHA,
  KARANA_SHORT,
  meaningOf,
  NAKSHATRA_SHORT,
  TITHI_SHORT,
  WEEKDAY,
  YOGA_SHORT,
  type PlanetName,
} from '../copy';

export interface SummaryInput {
  /** The verdict card's own words for the day. */
  verdict: string;
  /** The chapter running, and whose it is. Null while no birth is saved. */
  chapter: { lord: PlanetName; name: string; isSelf: boolean } | null;
  /** The five limbs, as the server names them. Null where a payload has none. */
  dayLord: string | null;
  tithi: string | null;
  nakshatra: string | null;
  yoga: string | null;
  karana: string | null;
}

/**
 * The day in one paragraph: the verdict, the chapter, and the five limbs.
 *
 * The limbs come in the order the tradition counts them, which is a convention
 * and not a ranking, and they are set side by side with no word that resolves
 * one against another. A disruptive yoga can stand next to a favourable karana,
 * because in the almanac it does; weighing them is the reader's to do. The
 * four that move on during the day stand under "At sunrise", which is when the
 * server read them. The windows are left out: their card says when each one
 * is, and a paragraph cannot.
 *
 * This is the one place the app builds a sentence at runtime. Each limb is a
 * whole clause in `copy`, so one with no phrase - a value a newer server sent,
 * or a saved day without it - takes its clause with it and leaves the rest a
 * sentence.
 */
export function summarise(input: SummaryInput): string {
  const limbs = [
    limb(copy.summaryTithi, TITHI_SHORT, input.tithi),
    limb(copy.summaryNakshatra, NAKSHATRA_SHORT, input.nakshatra),
    limb(copy.summaryYoga, YOGA_SHORT, input.yoga),
    limb(copy.summaryKarana, KARANA_SHORT, input.karana),
  ].filter((clause) => clause !== null);
  return [
    opening(input),
    lordSentence(input.dayLord),
    limbs.length > 0
      ? fill(copy.summaryAtSunrise, { limbs: limbs.join(copy.summaryBreak) })
      : null,
  ]
    .filter((sentence) => sentence !== null)
    .join(' ');
}

function opening({ verdict, chapter }: SummaryInput): string {
  if (chapter === null) return fill(copy.summaryOpenAlone, { verdict });
  return fill(chapter.isSelf ? copy.summaryOpenSelf : copy.summaryOpenOther, {
    verdict,
    name: chapter.name,
    planet: GRAHA[chapter.lord],
  });
}

function lordSentence(dayLord: string | null): string | null {
  if (dayLord === null) return null;
  const weekday = meaningOf(WEEKDAY, dayLord);
  const planet = meaningOf(DAY_LORD_LABEL, dayLord);
  const short = meaningOf(DAY_LORD_SHORT, dayLord);
  return weekday && planet && short ? fill(copy.summaryDayLord, { weekday, planet, short }) : null;
}

function limb(clause: string, phrases: Record<string, string>, value: string | null): string | null {
  const short = value === null ? null : meaningOf(phrases, value);
  return value !== null && short ? fill(clause, { value, short }) : null;
}
