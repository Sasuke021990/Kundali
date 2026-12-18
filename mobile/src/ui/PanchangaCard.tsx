import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import type { components } from '../api/generated/contract';
import {
  copy,
  DAY_LORD,
  DAY_LORD_LABEL,
  describe,
  fill,
  KARANA,
  meaningOf,
  NAKSHATRA,
  TITHI,
  YOGA,
} from '../copy';
import { TERM_WORD, type GlossaryKey } from '../copy/glossary';
import { describeTime } from '../domain/time';
import { wallClock } from '../domain/today';
import { MIN_TAP, radius, space, type TileTone } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from './Card';
import { PlainHeading } from './PlainHeading';
import { Term } from './Term';
import { Text } from './Text';
import { Tile, useTileColours } from './Tile';

type DailyPanchanga = components['schemas']['DailyPanchanga'];
type Instant = components['schemas']['Instant'];

export interface PanchangaCardProps {
  day: DailyPanchanga;
  /** The live reading, when there is one. Never shown from a saved day. */
  instant?: Instant | null;
  heading: string;
  testID: string;
}

/**
 * One solar day: its sunrise, its five limbs, and what is true at this moment.
 *
 * The limbs come in the order the word panchanga counts them, the day lord
 * first. Sunrise and sunset stay rows because they are times: a point with
 * nothing to say under it would be worse than a row. What holds now is names
 * alone, since its readings would be the ones printed just above.
 */
export function PanchangaCard({ day, instant = null, heading, testID }: PanchangaCardProps) {
  const { solar_day: solar, attributes } = day;
  return (
    <View testID={testID} style={styles.group}>
      <PlainHeading name={heading} />
      <Card>
        <Row
          label={copy.todaySunrise}
          term="sunrise"
          value={describeTime(wallClock(solar.sunrise).time)}
        />
        <Row
          label={copy.todaySunset}
          term="sunset"
          value={describeTime(wallClock(solar.sunset).time)}
        />
        <Point
          kind={copy.todayDayLord}
          term="dayLord"
          value={describe(DAY_LORD_LABEL, solar.day_lord)}
          means={meaningOf(DAY_LORD, solar.day_lord)}
          testID={`${testID}-dayLord`}
        />
      </Card>

      <View testID={`${testID}-at-sunrise`} style={styles.section}>
        <Text variant="label" tone="muted">
          {copy.todayAtSunrise}
        </Text>
        <View style={styles.grid}>
        <Point
          tile={['butter', 'moon-outline']}
          kind={copy.todayTithi}
          term="tithi"
          value={attributes.tithi.name}
          means={meaningOf(TITHI, attributes.tithi.name)}
          flag={attributes.tithi.is_rikta && 'rikta'}
          testID={`${testID}-tithi`}
        />
        <Point
          tile={['mint', 'star-outline']}
          kind={copy.todayNakshatra}
          term="nakshatra"
          value={attributes.nakshatra.name}
          means={meaningOf(NAKSHATRA, attributes.nakshatra.name)}
          testID={`${testID}-nakshatra`}
        />
        <Point
          tile={['sky', 'sparkles-outline']}
          kind={copy.todayYoga}
          term="yoga"
          value={attributes.yoga.name}
          means={meaningOf(YOGA, attributes.yoga.name)}
          flag={attributes.yoga.is_malefic && 'maleficYoga'}
          testID={`${testID}-yoga`}
        />
        <Point
          tile={['peach', 'hourglass-outline']}
          kind={copy.todayKarana}
          term="karana"
          value={attributes.karana.name}
          means={meaningOf(KARANA, attributes.karana.name)}
          flag={attributes.karana.is_bhadra && 'bhadra'}
          testID={`${testID}-karana`}
        />
        </View>
      </View>

      {instant ? (
        <Card testID={`${testID}-now`}>
          <Text variant="label" tone="muted">
            {copy.todayNow}
          </Text>
          <Row label={copy.todayTithi} term="tithi" value={instant.tithi.name} />
          <Row label={copy.todayKarana} term="karana" value={instant.karana.name} />
        </Card>
      ) : null}
    </View>
  );
}

/** A time or a name, with the word to look up beside it. */
function Row({ label, term, value }: { label: string; term: GlossaryKey; value: string }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: palette.border }]}>
      <Term name={term}>{label}</Term>
      <Text>{value}</Text>
    </View>
  );
}

/**
 * One limb: what it is today, the kind of thing that is, and what it is good for.
 *
 * The reading is the point of it: a reader told "Krishna Chaturdashi (Tithi)"
 * and nothing else has learnt nothing. A value this build has no reading for
 * keeps its line and says no more, rather than apologising where three
 * sentences should be.
 */
function Point({
  value,
  kind,
  term,
  means,
  flag,
  tile,
  testID,
}: {
  /** A tile of its own, in a tone with an icon, for the four limbs of the day. */
  tile?: [TileTone, ComponentProps<typeof Ionicons>['name']];
  value: string;
  kind: string;
  term: GlossaryKey;
  means: string | null;
  /**
   * A mark the almanac puts on this value - a rikta tithi, the Bhadra karana,
   * a difficult yoga - shown as a second bracketed word to tap.
   */
  flag?: GlossaryKey | false;
  testID: string;
}) {
  if (tile) {
    const [tone, icon] = tile;
    return (
      <Tile tone={tone} testID={testID} style={styles.tile}>
        <TileIcon name={icon} />
        <Text style={styles.value}>{value}</Text>
        <View style={styles.claim}>
          <Term name={term} shown={fill(copy.todayKind, { kind })}>
            {kind}
          </Term>
          {flag ? (
            <Term name={flag} shown={fill(copy.todayKind, { kind: TERM_WORD[flag] })}>
              {TERM_WORD[flag]}
            </Term>
          ) : null}
        </View>
        {means ? <Text tone="muted">{means}</Text> : null}
      </Tile>
    );
  }
  return (
    <View testID={testID} style={styles.point}>
      <View style={styles.mark} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Text>{copy.todayPointMark}</Text>
      </View>
      <View style={styles.body}>
        <View style={styles.claim}>
          <Text style={styles.value}>{value}</Text>
          <Term name={term} shown={fill(copy.todayKind, { kind })}>
            {kind}
          </Term>
          {flag ? (
            <Term name={flag} shown={fill(copy.todayKind, { kind: TERM_WORD[flag] })}>
              {TERM_WORD[flag]}
            </Term>
          ) : null}
        </View>
        {means ? <Text tone="muted">{means}</Text> : null}
      </View>
    </View>
  );
}

/** An outline icon in a white circle, in the tile's own darker shade. */
function TileIcon({ name }: { name: ComponentProps<typeof Ionicons>['name'] }) {
  const colours = useTileColours();
  return (
    <View
      style={styles.icon}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Ionicons name={name} size={20} color={colours?.title} accessible={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.md },
  section: { gap: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: { flexGrow: 1, flexBasis: '45%' },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  point: { flexDirection: 'row', gap: space.sm, paddingVertical: space.xs },
  // Level with the value beside it, whose line is at least a tap target tall.
  mark: { minHeight: MIN_TAP, justifyContent: 'center' },
  body: { flex: 1 },
  // Wraps, so the kind drops below a long value at the largest text size.
  claim: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm },
  value: { fontWeight: '600' },
});
