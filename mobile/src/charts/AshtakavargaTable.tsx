import { StyleSheet, View } from 'react-native';

import type { NatalChartResult, TimingResult } from '../api/client';
import { copy, describe, fill, POTENCY, POTENCY_LABEL } from '../copy';
import { describeDob } from '../domain/time';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Term } from '../ui/Term';
import { Text } from '../ui/Text';
import { SIGN_NAMES } from './model';

type TransitRow = NonNullable<TimingResult['ashtakavarga']['transit_filter_status']>[number];

export interface AshtakavargaTableProps {
  ashtakavarga: NatalChartResult['ashtakavarga'];
  /**
   * The slow planets' current signs, from Today's saved timing. Null when none
   * has been saved — the Chart tab makes no call of its own for it.
   */
  transits?: TransitRow[] | null;
  /** The day those rows were worked out: `YYYY-MM-DD`. */
  transitsOn?: string | null;
}

/** Lists the planets a row covers as prose: "Jupiter, Saturn, Rahu and Ketu". */
function listPlanets(rows: TransitRow[]): string {
  const names = rows.map((row) => row.planet);
  if (names.length < 2) return names.join('');
  return `${names.slice(0, -1).join(', ')} ${copy.and} ${names[names.length - 1]}`;
}

/**
 * Points by sign, and what each planet contributes.
 *
 * A sign is banded only where the server has judged it — the four signs the
 * slow planets are crossing. The app works out no threshold of its own, so
 * every other sign stays a number against the benchmark.
 */
export function AshtakavargaTable({
  ashtakavarga,
  transits = null,
  transitsOn = null,
}: AshtakavargaTableProps) {
  const { palette } = useTheme();
  const tables = ashtakavarga.bhinnashtakavarga;
  const givers = (Object.keys(tables) as (keyof typeof tables)[]).sort();
  const rows = transits ?? [];
  const bySign = new Map(rows.map((row) => [row.sign, row]));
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
          <View style={styles.value}>
            <Text>{String(ashtakavarga.sarvashtakavarga[sign] ?? 0)}</Text>
            {bySign.has(sign) ? (
              <Text tone="muted">{describe(POTENCY_LABEL, bySign.get(sign)!.transit_potency)}</Text>
            ) : null}
          </View>
        </View>
      ))}

      <View style={styles.row}>
        <Text variant="label" tone="muted">
          {copy.chartTotalBindus}
        </Text>
        <Text>{String(ashtakavarga.total_bindus)}</Text>
      </View>
      <View style={styles.row} testID="benchmark">
        <Term name="benchmark">{copy.chartBenchmark}</Term>
        <Text>{String(ashtakavarga.benchmark)}</Text>
      </View>

      {rows.length ? (
        <View testID="sav-transits" style={styles.table}>
          <Text variant="title">{copy.chartTransits}</Text>
          <Text tone="muted">{fill(copy.chartTransitsNote, { planets: listPlanets(rows) })}</Text>
          {transitsOn ? (
            <Text tone="muted">
              {fill(copy.chartCalculatedOn, { date: describeDob(transitsOn) })}
            </Text>
          ) : null}
          {rows.map((row) => (
            <View
              key={row.planet}
              testID={`sav-transit-${row.planet}`}
              style={[styles.giver, { borderBottomColor: palette.border }]}
            >
              <Text variant="title">{fill(copy.chartTransitIn, { planet: row.planet, sign: row.sign })}</Text>
              <Text>{describe(POTENCY, row.transit_potency)}</Text>
              <Text tone="muted">
                {fill(copy.chartSignBindus, { bindus: row.bindus })}
                {row.planet_bindus === null || row.planet_bindus === undefined
                  ? ''
                  : `  ${fill(copy.chartOwnBindus, { bindus: row.planet_bindus })}`}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      <Text variant="title">{copy.chartBhinna}</Text>
      <Text tone="muted">
        <Term name="bindu">{copy.chartBinduTerm}</Term>
      </Text>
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
  value: { alignItems: 'flex-end' },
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
