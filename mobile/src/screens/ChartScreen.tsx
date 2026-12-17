import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { AbbreviationKey } from '../charts/AbbreviationKey';
import { AshtakavargaTable } from '../charts/AshtakavargaTable';
import { exactTimeMatters } from '../charts/exactTime';
import { HouseSheet } from '../charts/HouseSheet';
import { HowWorkedOut } from '../charts/HowWorkedOut';
import { KeyFacts } from '../charts/KeyFacts';
import { chartModel, type ChartHouse, type Division } from '../charts/model';
import { NavamshaDetails } from '../charts/NavamshaDetails';
import { NorthIndianChart } from '../charts/NorthIndianChart';
import { PlanetsNow } from '../charts/PlanetsNow';
import { PlanetTable } from '../charts/PlanetTable';
import { SouthIndianChart } from '../charts/SouthIndianChart';
import { copy } from '../copy';
import { useServices } from '../services';
import { space } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { Text } from '../ui/Text';
import { ChartGate, type Crossing } from './ChartGate';

export type ChartStyle = 'north' | 'south';

export interface ChartScreenProps {
  onAdd: () => void;
  size?: number;
}

const DEFAULT_SIZE = 320;
const STYLE_KEY = 'chart_style';

/**
 * The chart itself: the diagram, the planets, the navamsha, the ashtakavarga.
 *
 * One scroll, and no sub-tabs. The four buttons that used to sit at the top
 * were the literal cause of a reader having to navigate through charts to find
 * anything, and with the five life areas lifted out to their own tab, three of
 * the remaining four were views of the same chart with no reason to be
 * mutually exclusive.
 *
 * This tab keeps the traditional vocabulary - lagna, navamsha, ashtakavarga,
 * bindus, the sign and nakshatra names - where the rest of the app now leads
 * with plain words. That is a decision and not an oversight: the diagrams are
 * for a reader who already reads charts, and a practitioner checking this
 * against Jagannatha Hora needs the words that match it.
 *
 * The note about the exact birth time sits with the diagram it is about. A
 * lagna can be safe in the birth chart and close to an edge in the navamsha,
 * and one note at the top of a screen showing both would not say which.
 *
 * Every detail the server sends that no other tab shows is here, in plain
 * words with the traditional term beside it: the key facts first, then each
 * planet's strength, rulership and aspects, the navamsha in words, where the
 * planets are now, and last the settings the chart was worked out with.
 */
export function ChartScreen({ onAdd, size = DEFAULT_SIZE }: ChartScreenProps) {
  const { store } = useServices();
  const [style, setStyle] = useState<ChartStyle>('north');
  // Which house, and which of the two diagrams it was read from. A bare
  // number would resolve against whichever chart the sheet happened to use.
  const [openHouse, setOpenHouse] = useState<{ house: number; division: Division } | null>(null);

  useEffect(() => {
    void store.getMeta(STYLE_KEY).then((saved) => {
      if (saved === 'south' || saved === 'north') setStyle(saved);
    });
  }, [store]);

  const choose = useCallback(
    async (next: ChartStyle) => {
      setStyle(next);
      await store.setMeta(STYLE_KEY, next);
    },
    [store],
  );

  return (
    <ChartGate title={copy.chartTitle} onAdd={onAdd}>
      {({ chart, timing, transits }) => (
        <>
          <Text variant="heading" accessibilityRole="header">
            {copy.chartFactsName}
          </Text>
          <KeyFacts chart={chart} />

          <View style={styles.group}>
            <Text variant="label" tone="muted">
              {copy.chartStyle}
            </Text>
            <View style={styles.row}>
              <Button
                title={copy.chartNorth}
                variant={style === 'north' ? 'primary' : 'secondary'}
                onPress={() => void choose('north')}
              />
              <Button
                title={copy.chartSouth}
                variant={style === 'south' ? 'primary' : 'secondary'}
                onPress={() => void choose('south')}
              />
            </View>
          </View>

          {exactTimeMatters(chart, 'd1') ? <Notice message={copy.timeNote} /> : null}
          <Diagram
            chart={chart}
            division="d1"
            style={style}
            size={size}
            onPressHouse={(house) => setOpenHouse({ house, division: 'd1' })}
          />
          <OpenHouse
            chart={chart}
            open={openHouse}
            division="d1"
            from={copy.chartTitle}
            onClose={() => setOpenHouse(null)}
          />
          <PlanetTable chart={chart} />
          <AbbreviationKey />

          <Text variant="heading" accessibilityRole="header">
            {copy.chartTabNavamsha}
          </Text>
          {exactTimeMatters(chart, 'd9') ? <Notice message={copy.timeNote} /> : null}
          <Diagram
            chart={chart}
            division="d9"
            style={style}
            size={size}
            onPressHouse={(house) => setOpenHouse({ house, division: 'd9' })}
            testIDSuffix="navamsha"
          />
          <OpenHouse
            chart={chart}
            open={openHouse}
            division="d9"
            from={copy.chartTabNavamsha}
            onClose={() => setOpenHouse(null)}
          />
          <Text tone="muted">{copy.chartNavamshaMeans}</Text>
          <NavamshaDetails chart={chart} />

          <Text variant="heading" accessibilityRole="header">
            {copy.chartNowName}
          </Text>
          <PlanetsNow timing={timing} />

          {chart.ashtakavarga ? (
            <>
              <Text variant="heading" accessibilityRole="header">
                {copy.chartTabAshtakavarga}
              </Text>
              <AshtakavargaTable
                ashtakavarga={chart.ashtakavarga}
                transits={transits?.rows ?? null}
                transitsOn={transits?.savedOn ?? null}
              />
            </>
          ) : null}

          <Text variant="heading" accessibilityRole="header">
            {copy.chartHowName}
          </Text>
          <HowWorkedOut chart={chart} />
        </>
      )}
    </ChartGate>
  );
}

function Diagram({
  chart,
  division,
  style,
  size,
  onPressHouse,
  testIDSuffix = 'chart',
}: {
  chart: NatalChartResult;
  division: Division;
  style: ChartStyle;
  size: number;
  onPressHouse: (house: number) => void;
  testIDSuffix?: string;
}) {
  const model = chartModel(chart, division);
  const testID = `${style}-${testIDSuffix}`;
  return style === 'north' ? (
    <NorthIndianChart model={model} size={size} onPressHouse={onPressHouse} testID={testID} />
  ) : (
    <SouthIndianChart model={model} size={size} onPressHouse={onPressHouse} testID={testID} />
  );
}

/**
 * The house a reader tapped, read out of the chart they tapped it on.
 *
 * One of these sits under each diagram and renders only for taps on that one,
 * so the sheet appears where the reader is looking. The sheet is an inline
 * card rather than a modal and the screen does not scroll to it: rendered once
 * at the foot it would open below the planet table, the navamsha and the
 * ashtakavarga, and a tap at the top of the screen would move nothing.
 *
 * The navamsha's ninth house is not the birth chart's, so the division decides
 * which model the number is resolved against, and the sheet says which chart
 * it came from.
 */
function OpenHouse({
  chart,
  open,
  division,
  from,
  onClose,
}: {
  chart: NatalChartResult;
  open: { house: number; division: Division } | null;
  division: Division;
  from: string;
  onClose: () => void;
}) {
  if (!open || open.division !== division) return null;
  const model = chartModel(chart, division);
  const house: ChartHouse | null = model.houses[open.house - 1] ?? null;
  return house ? <HouseSheet house={house} from={from} onClose={onClose} /> : null;
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
