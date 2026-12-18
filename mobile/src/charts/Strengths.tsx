import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { copy, fill } from '../copy';
import { HOUSE_ORDINAL, HOUSE_TOPIC } from '../copy/birth';
import { TERM_WORD } from '../copy/glossary';
import { space, type TileTone } from '../theme/tokens';
import { PlainHeading } from '../ui/PlainHeading';
import { Term } from '../ui/Term';
import { Text } from '../ui/Text';
import { Tile } from '../ui/Tile';
import { SIGN_NAMES, signNumber } from './model';

const SHOWN = 2;

/**
 * The houses whose signs carry the most and the fewest ashtakavarga points,
 * counting signs from the rising sign. Ties at either edge go to the lower
 * house, so the same chart always names the same houses.
 */
export function strengths(chart: NatalChartResult): { most: number[]; least: number[] } | null {
  const points = chart.ashtakavarga?.sarvashtakavarga;
  const first = signNumber(chart.lagna.sign);
  if (!points || first < 1) return null;
  const houses = Array.from({ length: 12 }, (_, i) => {
    const sign = SIGN_NAMES[(first - 1 + i) % 12]!;
    return { house: i + 1, points: points[sign] ?? 0 };
  });
  const byHouse = (a: { house: number }, b: { house: number }) => a.house - b.house;
  const most = [...houses].sort((a, b) => b.points - a.points || byHouse(a, b)).slice(0, SHOWN);
  const least = [...houses].sort((a, b) => a.points - b.points || byHouse(a, b)).slice(0, SHOWN);
  return {
    most: most.sort(byHouse).map((row) => row.house),
    least: least.sort(byHouse).map((row) => row.house),
  };
}

/**
 * The parts of life the chart's points favour most and least, in their plain
 * names. No points and no sign names: those stay with the astrologer.
 */
export function Strengths({ chart }: { chart: NatalChartResult }) {
  const found = strengths(chart);
  if (!found) return null;
  return (
    <View testID="chart-strengths" style={styles.card}>
      <PlainHeading name={copy.chartStrengthsName} />
      <Text tone="muted">{copy.chartStrengthsIntro}</Text>
      <View style={styles.pair}>
        <Group testID="strengths-most" tone="mint" title={copy.chartStrengthsMost} houses={found.most} />
        <Group testID="strengths-least" tone="peach" title={copy.chartStrengthsLeast} houses={found.least} />
      </View>
      <View style={styles.term}>
        <Term name="ashtakavarga">{TERM_WORD.ashtakavarga}</Term>
      </View>
    </View>
  );
}

function Group({
  title,
  houses,
  tone,
  testID,
}: {
  title: string;
  houses: number[];
  tone: TileTone;
  testID: string;
}) {
  return (
    <Tile tone={tone} testID={testID} style={styles.group}>
      <Text variant="label">{title}</Text>
      {houses.map((house) => (
        <View key={house} testID={`strength-${house}`} style={styles.row}>
          <Text>{capitalise(HOUSE_TOPIC[house] ?? '')}</Text>
          <Text tone="muted">{fill(copy.chartStrengthsWhere, { house: HOUSE_ORDINAL[house] ?? '' })}</Text>
        </View>
      ))}
    </Tile>
  );
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
  pair: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  group: { flexGrow: 1, flexBasis: '45%', gap: space.xs },
  row: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xs },
  term: { flexDirection: 'row', marginTop: space.xs },
});
