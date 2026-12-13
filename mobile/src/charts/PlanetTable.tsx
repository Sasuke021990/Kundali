import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { copy, GRAHA } from '../copy';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Term } from '../ui/Term';
import { Text } from '../ui/Text';
import { GRAHA_ORDER } from './model';

export interface PlanetTableProps {
  chart: NatalChartResult;
}

/** Every planet with where it stands, in words rather than symbols. */
export function PlanetTable({ chart }: PlanetTableProps) {
  const { palette } = useTheme();
  return (
    <View testID="planet-table" style={styles.table}>
      <Text variant="title">{copy.chartPlanets}</Text>
      {GRAHA_ORDER.map((name) => {
        const planet = chart.planets[name];
        return (
          <View key={name} style={[styles.row, { borderBottomColor: palette.border }]}>
            <Text variant="title">{GRAHA[name]}</Text>
            <Text>{`${planet.sign} ${planet.degree_in_sign.toFixed(2)}°`}</Text>
            <Text tone="muted">
              {`${planet.nakshatra}, `}
              <Term name="pada">{copy.chartPada}</Term>
              {` ${planet.pada}`}
            </Text>
            <Text tone="muted">{`House ${planet.house}`}</Text>
            <View style={styles.marks}>
              {planet.is_retrograde ? (
                <Term name="retrograde">{copy.chartRetrograde}</Term>
              ) : null}
              {planet.is_combust ? <Term name="combust">{copy.chartCombust}</Term> : null}
            </View>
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
  marks: { flexDirection: 'row', gap: space.md },
});
