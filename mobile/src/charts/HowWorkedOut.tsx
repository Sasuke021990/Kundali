import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { copy, fill } from '../copy';
import { describeDate } from '../domain/time';
import { space } from '../theme/tokens';
import { Text } from '../ui/Text';
import { Marks } from './Marks';
import { degrees } from './words';

/**
 * The settings the chart was calculated with: the zodiac correction, the
 * exact place, the birth moment in universal time, and the height used.
 *
 * Nothing here changes the reading. It is what a reader needs to check this
 * chart against another program, and the first thing to look at when the two
 * disagree.
 */
export function HowWorkedOut({ chart }: { chart: NatalChartResult }) {
  const { ayanamsa, coordinates, elevation_assumed, utc_datetime } = chart.metadata;
  // The server sends UTC already; reading it through Date keeps the clock
  // right even if a later version writes the offset another way.
  const utc = new Date(utc_datetime).toISOString();
  return (
    <View testID="how-worked-out" style={styles.list}>
      <View>
        <Text>
          {fill(copy.chartHowZodiac, {
            system: ayanamsa.system,
            degrees: degrees(ayanamsa.value_deg),
          })}
        </Text>
        <Marks terms={['ayanamsa']} />
      </View>
      <Text>
        {fill(copy.chartHowPlace, {
          latitude: fill(coordinates.latitude < 0 ? copy.chartSouthOf : copy.chartNorthOf, {
            degrees: degrees(Math.abs(coordinates.latitude)),
          }),
          longitude: fill(coordinates.longitude < 0 ? copy.chartWestOf : copy.chartEastOf, {
            degrees: degrees(Math.abs(coordinates.longitude)),
          }),
        })}
      </Text>
      <Text>
        {fill(copy.chartHowUtc, {
          time: utc.slice(11, 16),
          date: describeDate(utc.slice(0, 10)),
        })}
      </Text>
      <Text>
        {elevation_assumed || coordinates.elevation_m == null
          ? copy.chartHowSeaLevel
          : fill(copy.chartHowHeight, { metres: Math.round(coordinates.elevation_m) })}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.sm },
});
