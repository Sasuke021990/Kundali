import { StyleSheet, View } from 'react-native';

import type { components } from '../api/generated/contract';
import { copy } from '../copy';
import { describeTime } from '../domain/time';
import { wallClock } from '../domain/today';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Card } from './Card';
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
      <Text variant="title">{heading}</Text>
      <Row label={copy.todaySunrise} value={describeTime(wallClock(solar.sunrise).time)} />
      <Row label={copy.todaySunset} value={describeTime(wallClock(solar.sunset).time)} />
      <Row label={copy.todayDayLord} value={solar.day_lord} />

      <View testID={`${testID}-at-sunrise`} style={styles.section}>
        <Text variant="label" tone="muted">
          {copy.todayAtSunrise}
        </Text>
        <Row label={copy.todayTithi} value={attributes.tithi.name} />
        <Row label={copy.todayNakshatra} value={attributes.nakshatra.name} />
        <Row label={copy.todayYoga} value={attributes.yoga.name} />
        <Row label={copy.todayKarana} value={attributes.karana.name} />
      </View>

      {instant ? (
        <View testID={`${testID}-now`} style={styles.section}>
          <Text variant="label" tone="muted">
            {copy.todayNow}
          </Text>
          <Row label={copy.todayTithi} value={instant.tithi.name} />
          <Row label={copy.todayKarana} value={instant.karana.name} />
        </View>
      ) : null}
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: palette.border }]}>
      <Text tone="muted">{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.xs, paddingTop: space.sm },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.md,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
