import { StyleSheet, View } from 'react-native';

import { copy, describe, DIGNITY, fill, GRAHA, PLANET } from '../copy';
import type { GlossaryKey } from '../copy/glossary';
import type { Dignity, PlanetName } from '../copy/values';
import { describeDob, describeMonth } from '../domain/time';
import { space } from '../theme/tokens';
import { Illustration } from './Illustration';
import type { IllustrationName } from './illustrations';
import { PlainHeading } from './PlainHeading';
import { Term } from './Term';
import { Text } from './Text';
import { Tile } from './Tile';
import { WhyPanel } from './WhyPanel';

/** The three levels running at once, longest first. */
export type DashaLevelName = 'chapter' | 'period' | 'stretch';

export interface DashaLevelReading {
  lord: PlanetName;
  /** `YYYY-MM-DD`, or null from an answer saved before the server sent dates. */
  end: string | null;
}

export interface DashaCardProps {
  /** Whose period this is. Shown only when it is not the reader's own. */
  name: string;
  /** Whether this is the profile the reader marked as theirs. */
  isSelf: boolean;
  levels: Record<DashaLevelName, DashaLevelReading>;
  /** Set when this is a saved period rather than a fresh one: `YYYY-MM-DD`. */
  savedOn?: string | null;
  /** How the chapter's lord sits in this chart. Null if no chart is saved. */
  dignity?: Dignity | null;
  /** The soonest boundary ahead, who takes over at it, and what it ends. */
  nextChange?: { date: string; planet: PlanetName; level: DashaLevelName } | null;
}

const LEVELS: readonly [DashaLevelName, string, GlossaryKey][] = [
  ['chapter', copy.todayLevelChapter, 'mahadasha'],
  ['period', copy.todayLevelPeriod, 'antardasha'],
  ['stretch', copy.todayLevelStretch, 'pratyantardasha'],
];

const NEXT_SENTENCE: Record<DashaLevelName, string> = {
  chapter: copy.todayNextChapter,
  period: copy.todayNextPeriod,
  stretch: copy.todayNextStretch,
};

/**
 * The dasha running for the profile on screen, and what it is about.
 *
 * The chapter leads, dated by its own end, with the word for it quiet beneath.
 * The next change is usually a much shorter level's, so its sentence says which
 * level changes: the two dates sit one above the other and can be years apart.
 *
 * The three levels, what the chapter's lord stands for and how it sits in this
 * chart are the working, one tap away. Anything the server or the phone does
 * not have costs its own line and nothing else.
 */
export function DashaCard({
  name,
  isSelf,
  levels,
  savedOn = null,
  dignity = null,
  nextChange = null,
}: DashaCardProps) {
  const { lord } = levels.chapter;
  return (
    <Tile tone="butter" testID="dasha">
      <View style={styles.top}>
        <Illustration name={planetPicture(lord)} size={72} />
        <View style={styles.words}>
          <PlainHeading
            name={copy.todayPeriodName}
            line={chapterLine(levels.chapter, name, isSelf)}
            term="mahadasha"
          />
        </View>
      </View>
      {nextChange ? (
        <Text>
          {fill(NEXT_SENTENCE[nextChange.level], {
            date: describeDob(nextChange.date),
            planet: GRAHA[nextChange.planet],
          })}
        </Text>
      ) : null}
      <WhyPanel reasons={[]} testID="dasha-why">
        {LEVELS.map(([level, label, term]) => (
          <View key={level} style={styles.level}>
            <Term name={term}>{label}</Term>
            <Text style={styles.value}>{levelValue(levels[level])}</Text>
          </View>
        ))}
        <Text tone="muted">{describe(PLANET, lord)}</Text>
        {dignity ? (
          <Text tone="muted">{fill(describe(DIGNITY, dignity), { planet: GRAHA[lord] })}</Text>
        ) : null}
        {savedOn ? (
          <Text tone="muted">{fill(copy.chartCalculatedOn, { date: describeDob(savedOn) })}</Text>
        ) : null}
      </WhyPanel>
    </Tile>
  );
}

/** The planet's picture, named by its Sanskrit name: `Shani` is `planet-shani`. */
export function planetPicture(planet: PlanetName): IllustrationName {
  return `planet-${GRAHA[planet].toLowerCase()}` as IllustrationName;
}

/** The chapter in one sentence: whose it is, and when it ends if that is known. */
function chapterLine(chapter: DashaLevelReading, name: string, isSelf: boolean): string {
  const planet = GRAHA[chapter.lord];
  if (chapter.end === null) {
    return fill(isSelf ? copy.todayChapterSelfUndated : copy.todayChapterOtherUndated, {
      name,
      planet,
    });
  }
  return fill(isSelf ? copy.todayChapterSelf : copy.todayChapterOther, {
    name,
    planet,
    until: describeMonth(chapter.end),
  });
}

function levelValue({ lord, end }: DashaLevelReading): string {
  if (end === null) return GRAHA[lord];
  return fill(copy.todayLevelValue, { planet: GRAHA[lord], date: describeDob(end) });
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  words: { flex: 1 },
  level: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  // So the value wraps at the largest text size instead of leaving the card.
  value: { flexShrink: 1 },
});
