import { StyleSheet, View } from 'react-native';

import type { components } from '../api/generated/contract';
import {
  copy,
  DAY_LORD,
  DAY_LORD_LABEL,
  describe,
  KARANA,
  NAKSHATRA,
  TITHI,
  YOGA,
} from '../copy';
import type { GlossaryKey } from '../copy/glossary';
import { describeTime } from '../domain/time';
import { wallClock } from '../domain/today';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from './Card';
import { Term } from './Term';
import { Text } from './Text';

type DailyPanchanga = components['schemas']['DailyPanchanga'];
type Instant = components['schemas']['Instant'];

export interface PanchangaCardProps {
  day: DailyPanchanga;
  /** The live reading, when there is one. Never shown from a saved day. */
  instant?: Instant | null;
  heading: string;
  testID: string;
}

/** One solar day: its sunrise, its limbs, and what is true at this moment. */
export function PanchangaCard({ day, instant = null, heading, testID }: PanchangaCardProps) {
  const { solar_day: solar, attributes } = day;
  return (
    <Card testID={testID}>
      <Text variant="title" accessibilityRole="header">
        {heading}
      </Text>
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
      <Row
        label={copy.todayDayLord}
        term="dayLord"
        value={describe(DAY_LORD_LABEL, solar.day_lord)}
        means={describe(DAY_LORD, solar.day_lord)}
      />

      <View testID={`${testID}-at-sunrise`} style={styles.section}>
        <Text variant="label" tone="muted">
          {copy.todayAtSunrise}
        </Text>
        <Row
          label={copy.todayTithi}
          term="tithi"
          value={attributes.tithi.name}
          means={describe(TITHI, attributes.tithi.name)}
        />
        <Row
          label={copy.todayNakshatra}
          term="nakshatra"
          value={attributes.nakshatra.name}
          means={describe(NAKSHATRA, attributes.nakshatra.name)}
        />
        <Row
          label={copy.todayYoga}
          term="yoga"
          value={attributes.yoga.name}
          means={describe(YOGA, attributes.yoga.name)}
        />
        <Row
          label={copy.todayKarana}
          term="karana"
          value={attributes.karana.name}
          means={describe(KARANA, attributes.karana.name)}
        />
      </View>

      {instant ? (
        <View testID={`${testID}-now`} style={styles.section}>
          <Text variant="label" tone="muted">
            {copy.todayNow}
          </Text>
          <Row label={copy.todayTithi} term="tithi" value={instant.tithi.name} />
          <Row label={copy.todayKarana} term="karana" value={instant.karana.name} />
        </View>
      ) : null}
    </Card>
  );
}

/**
 * A labelled value, what that value means, and the word to look up.
 *
 * The sentence is the point of the row: a reader who is told "Tithi — Krishna
 * Chaturdashi" and nothing else has learnt nothing. The label explains the
 * kind of thing; the sentence explains this particular one.
 */
function Row({
  label,
  term,
  value,
  means = null,
}: {
  label: string;
  term: GlossaryKey;
  value: string;
  means?: string | null;
}) {
  const { palette } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: palette.border }]}>
      <View style={styles.line}>
        <Term name={term}>{label}</Term>
        <Text>{value}</Text>
      </View>
      {means ? <Text tone="muted">{means}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.xs, paddingTop: space.sm },
  row: {
    gap: 2,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.md,
  },
});
