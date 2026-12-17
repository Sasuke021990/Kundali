import { StyleSheet, View } from 'react-native';

import type { TimingResult } from '../api/client';
import { copy, fill, GRAHA, rashiName } from '../copy';
import { describeDate } from '../domain/time';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../ui/Text';
import { Marks } from './Marks';
import { GRAHA_ORDER } from './model';
import { degrees } from './words';

/**
 * Where all nine planets are now, counted from the rising sign and from the
 * Chandra sign: the two starting points Indian astrology reads a transit from.
 *
 * It is Today's saved timing answer, read again. The Chart tab makes no call
 * of its own for it, so before Today has run there is nothing to show, and the
 * section says when there will be.
 */
export function PlanetsNow({ timing }: { timing: TimingResult | null }) {
  const { palette } = useTheme();
  if (!timing) return <Text tone="muted">{copy.chartNowNone}</Text>;
  const on = timing.target_timestamp.local.slice(0, 10);
  return (
    <View testID="planets-now" style={styles.table}>
      <Text tone="muted">{fill(copy.chartNowOn, { date: describeDate(on) })}</Text>
      {GRAHA_ORDER.map((name) => {
        const planet = timing.transits[name];
        if (!planet) return null;
        return (
          <View
            key={name}
            testID={`now-${name}`}
            style={[styles.row, { borderBottomColor: palette.border }]}
          >
            <Text variant="title">{GRAHA[name]}</Text>
            <Text>{`${rashiName(planet.sign)} ${degrees(planet.degree_in_sign)}°`}</Text>
            <Text tone="muted">
              {fill(copy.chartNowPlace, {
                fromRising: planet.house_from_lagna,
                fromMoon: planet.house_from_moon,
              })}
            </Text>
            <Marks
              terms={[planet.is_retrograde && 'retrograde', planet.is_combust && 'combust']}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { gap: space.sm },
  row: {
    gap: 2,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
