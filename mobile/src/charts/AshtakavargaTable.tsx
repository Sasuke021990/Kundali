import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { copy } from '../copy';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../ui/Text';
import { SIGN_NAMES } from './model';

export interface AshtakavargaTableProps {
  ashtakavarga: NatalChartResult['ashtakavarga'];
}

/** Points by sign, and what each planet contributes. */
export function AshtakavargaTable({ ashtakavarga }: AshtakavargaTableProps) {
  const { palette } = useTheme();
  const tables = ashtakavarga.bhinnashtakavarga;
  const givers = (Object.keys(tables) as (keyof typeof tables)[]).sort();
  return (
    <View testID="ashtakavarga" style={styles.table}>
      <Text variant="title">{copy.chartSarva}</Text>
      {SIGN_NAMES.map((sign) => (
        <View
          key={sign}
          testID={`sarva-${sign}`}
          style={[styles.row, { borderBottomColor: palette.border }]}
        >
          <Text>{sign}</Text>
          <Text>{String(ashtakavarga.sarvashtakavarga[sign] ?? 0)}</Text>
        </View>
      ))}

      <View style={styles.row}>
        <Text variant="label" tone="muted">
          {copy.chartTotalBindus}
        </Text>
        <Text>{String(ashtakavarga.total_bindus)}</Text>
      </View>
      <View style={styles.row} testID="benchmark">
        <Text variant="label" tone="muted">
          {copy.chartBenchmark}
        </Text>
        <Text>{String(ashtakavarga.benchmark)}</Text>
      </View>

      <Text variant="title">{copy.chartBhinna}</Text>
      {givers.map((planet) => {
        const points = tables[planet] ?? {};
        return (
          <View
            key={planet}
            testID={`bhinna-${planet}`}
            style={[styles.giver, { borderBottomColor: palette.border }]}
          >
            <Text variant="title">{planet}</Text>
            <Text tone="muted">
              {SIGN_NAMES.map((sign) => `${sign.slice(0, 3)} ${points[sign] ?? 0}`).join('  ')}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { gap: space.sm },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  giver: {
    gap: 2,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
