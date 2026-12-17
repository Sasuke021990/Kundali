import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { copy, fill, GRAHA, rashiName } from '../copy';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../ui/Text';
import { Marks } from './Marks';
import { GRAHA_ORDER } from './model';
import { DIGNITY_LINE, DIGNITY_TERM } from './words';

/**
 * The navamsha in words: its rising sign, and each planet's navamsha sign,
 * which ninth of its birth sign gave it, and how strong it is there.
 *
 * The diagram above already places every planet, but a reader had no way to
 * see the strength, the vargottama planets or the pushkara parts without
 * working them out. The server sends all of it.
 */
export function NavamshaDetails({ chart }: { chart: NatalChartResult }) {
  const { palette } = useTheme();
  const d9 = chart.navamsha_d9;
  return (
    <View testID="navamsha-details" style={styles.table}>
      <View testID="navamsha-rising" style={styles.block}>
        <Text variant="title">{fill(copy.chartNavamshaRising, { sign: rashiName(d9.lagna.d9_sign) })}</Text>
        <Text tone="muted">
          {fill(copy.chartNavamshaPart, { part: d9.lagna.navamsha_part, sign: rashiName(d9.lagna.d1_sign) })}
        </Text>
        {d9.lagna.is_vargottama ? <Text>{copy.chartVargottamaMeans}</Text> : null}
        {d9.lagna.is_pushkara_navamsha ? <Text>{copy.chartPushkaraMeans}</Text> : null}
        <Marks
          terms={[
            d9.lagna.is_vargottama && 'vargottama',
            d9.lagna.is_pushkara_navamsha && 'pushkara',
          ]}
        />
      </View>

      <Text variant="title">{copy.chartNavamshaPlanets}</Text>
      {GRAHA_ORDER.map((name) => {
        const planet = d9.planets[name];
        if (!planet) return null;
        return (
          <View
            key={name}
            testID={`navamsha-planet-${name}`}
            style={[styles.row, { borderBottomColor: palette.border }]}
          >
            <Text variant="title">{GRAHA[name]}</Text>
            <Text>{planet.d9_sign}</Text>
            <Text tone="muted">
              {fill(copy.chartNavamshaPart, { part: planet.navamsha_part, sign: rashiName(planet.d1_sign) })}
            </Text>
            <Text>{DIGNITY_LINE[planet.d9_dignity]}</Text>
            {planet.is_vargottama ? <Text>{copy.chartVargottamaMeans}</Text> : null}
            {planet.is_pushkara_navamsha ? <Text>{copy.chartPushkaraMeans}</Text> : null}
            <Marks
              terms={[
                DIGNITY_TERM[planet.d9_dignity],
                planet.is_vargottama && 'vargottama',
                planet.is_pushkara_navamsha && 'pushkara',
              ]}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { gap: space.sm },
  block: { gap: 2 },
  row: {
    gap: 2,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
