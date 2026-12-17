import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { copy, fill, GRAHA, rashiName } from '../copy';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Term } from '../ui/Term';
import { Text } from '../ui/Text';
import { Marks } from './Marks';
import { GRAHA_ORDER } from './model';
import { degrees, DIGNITY_LINE, DIGNITY_TERM, numberList } from './words';

export interface PlanetTableProps {
  chart: NatalChartResult;
}

/**
 * Every planet with where it stands, in words rather than symbols: its sign
 * and house, its nakshatra, how strong it is there, which houses it rules and
 * which it looks at.
 *
 * Strength, rulership and aspects were already in the chart and fed the
 * Reading tab's rules, but no screen listed them per planet. They are plain
 * sentences here, with the traditional word for anything unusual - exalted,
 * own sign, retrograde, combust, a planetary war - as a term to tap beneath.
 */
export function PlanetTable({ chart }: PlanetTableProps) {
  const { palette } = useTheme();
  return (
    <View testID="planet-table" style={styles.table}>
      <Text variant="title">{copy.chartPlanets}</Text>
      <View>
        <Text tone="muted">{copy.chartLooksMeans}</Text>
        <Marks terms={['aspect']} />
      </View>
      {GRAHA_ORDER.map((name) => {
        const planet = chart.planets[name];
        return (
          <View
            key={name}
            testID={`planet-${name}`}
            style={[styles.row, { borderBottomColor: palette.border }]}
          >
            <Text variant="title">{GRAHA[name]}</Text>
            <Text>
              {fill(copy.chartPlacing, {
                sign: rashiName(planet.sign),
                degrees: degrees(planet.degree_in_sign),
                house: planet.house,
              })}
            </Text>
            <Text tone="muted">
              {`${planet.nakshatra}, `}
              <Term name="pada">{copy.chartPada}</Term>
              {` ${planet.pada}`}
            </Text>
            <Text>{DIGNITY_LINE[planet.dignity]}</Text>
            <Text tone="muted">{`${rules(planet.lord_of_houses)} ${looks(planet.aspected_houses)}`.trim()}</Text>
            {planet.is_in_graha_yuddha ? <Text>{copy.chartWarMeans}</Text> : null}
            <Marks
              terms={[
                DIGNITY_TERM[planet.dignity],
                planet.is_retrograde && 'retrograde',
                planet.is_combust && 'combust',
                planet.is_in_graha_yuddha && 'grahaYuddha',
              ]}
            />
          </View>
        );
      })}
    </View>
  );
}

/** Rahu and Ketu rule no sign, so they rule no house; the row says so. */
function rules(houses: readonly number[]): string {
  if (houses.length === 0) return copy.chartRulesNone;
  if (houses.length === 1) return fill(copy.chartRulesOne, { house: houses[0] });
  return fill(copy.chartRulesMany, { houses: numberList(houses) });
}

function looks(houses: readonly number[]): string {
  if (houses.length === 0) return '';
  if (houses.length === 1) return fill(copy.chartLooksOne, { house: houses[0] });
  return fill(copy.chartLooksMany, { houses: numberList(houses) });
}


const styles = StyleSheet.create({
  table: { gap: space.sm },
  row: {
    gap: 2,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
