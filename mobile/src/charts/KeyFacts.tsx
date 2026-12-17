import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { copy, fill, grahaName } from '../copy';
import type { GlossaryKey } from '../copy/glossary';
import { space } from '../theme/tokens';
import { Text } from '../ui/Text';
import { Marks } from './Marks';
import { degrees } from './words';

/**
 * The three facts a reader is most often asked for: the rising sign, the Chandra
 * sign and the birth star. All three were in the chart already, but only as a
 * corner of a diagram or one row of nine, with nothing saying which they were.
 */
export function KeyFacts({ chart }: { chart: NatalChartResult }) {
  const { lagna } = chart;
  const moon = chart.planets.Moon;
  return (
    <View testID="key-facts" style={styles.list}>
      <Fact
        testID="fact-rising"
        label={copy.chartRisingSign}
        value={`${lagna.sign} ${degrees(lagna.degree_in_sign)}°`}
        detail={fill(copy.chartRisingDetail, {
          nakshatra: lagna.nakshatra,
          pada: lagna.pada,
          planet: grahaName(lagna.ruling_planet),
        })}
        means={copy.chartRisingMeans}
        term="lagna"
      />
      <Fact
        testID="fact-moon"
        label={copy.chartMoonSign}
        value={moon.sign}
        means={copy.chartMoonSignMeans}
        term="rashi"
      />
      <Fact
        testID="fact-star"
        label={copy.chartBirthStar}
        value={fill(copy.chartBirthStarValue, { nakshatra: moon.nakshatra, pada: moon.pada })}
        means={copy.chartBirthStarMeans}
        term="nakshatra"
      />
    </View>
  );
}

function Fact({
  label,
  value,
  detail,
  means,
  term,
  testID,
}: {
  label: string;
  value: string;
  detail?: string;
  means: string;
  term: GlossaryKey;
  testID: string;
}) {
  return (
    <View testID={testID} style={styles.fact}>
      <Text variant="label" tone="muted">
        {label}
      </Text>
      <Text variant="title">{value}</Text>
      {detail ? <Text>{detail}</Text> : null}
      <Text tone="muted">{means}</Text>
      <Marks terms={[term]} />
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
  fact: { gap: 2 },
});
