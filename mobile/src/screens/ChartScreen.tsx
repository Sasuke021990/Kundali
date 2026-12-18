import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { AbbreviationKey } from '../charts/AbbreviationKey';
import { AtBirth } from '../charts/AtBirth';
import { exactTimeMatters } from '../charts/exactTime';
import { HouseSheet } from '../charts/HouseSheet';
import { chartModel, type ChartHouse, type Division } from '../charts/model';
import { NorthIndianChart } from '../charts/NorthIndianChart';
import { RightNow } from '../charts/RightNow';
import { SouthIndianChart } from '../charts/SouthIndianChart';
import { Strengths } from '../charts/Strengths';
import { copy } from '../copy';
import { useServices } from '../services';
import { radius, shadow, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { PlainHeading } from '../ui/PlainHeading';
import { Text } from '../ui/Text';
import { ChartGate } from './ChartGate';

export type ChartStyle = 'north' | 'south';

export interface ChartScreenProps {
  onAdd: () => void;
  size?: number;
}

const DEFAULT_SIZE = 320;
const STYLE_KEY = 'chart_style';

/**
 * The chart for a reader new to astrology: four short parts, top to bottom.
 *
 * 1. Birth chart: the picture, its style, its short names, and the house a
 *    reader taps. It leads because it is what a reader opens this tab to see.
 * 2. At birth: the rising sign, Chandra sign and birth star, each with a line
 *    of what tradition says.
 * 3. Strengths: the parts of life the chart's points favour most and least.
 * 4. Right now: where the four slow planets are passing.
 *
 * The picture has a centred name like the cards but no card around it. A
 * card's border and padding would take 34 points from a 320-point diagram,
 * which then no longer fits a 360-point phone.
 *
 * The detailed sections are kept in the code and not shown: `PlanetTable`,
 * the navamsha (its diagram, notice, house sheet and `NavamshaDetails`),
 * `PlanetsNow`, `AshtakavargaTable` and `HowWorkedOut`. Readers met a dozen
 * sections of astrology words and felt lost; see
 * docs/superpowers/specs/2026-12-17-simple-chart-tab-design.md. Their tests
 * were removed with them, so only the type checker guards those files now.
 *
 * The note about the exact birth time sits with the diagram it is about.
 */
export function ChartScreen({ onAdd, size = DEFAULT_SIZE }: ChartScreenProps) {
  const { store } = useServices();
  const { palette } = useTheme();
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
      {({ chart, timing }) => (
        <>
          <View style={styles.group} testID="chart-picture">
            <PlainHeading name={copy.chartPictureName} />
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
          <View
            testID="chart-diagram-card"
            style={[styles.diagram, { backgroundColor: palette.background }]}
          >
            <Diagram
              chart={chart}
              division="d1"
              style={style}
              size={size}
              onPressHouse={(house) => setOpenHouse({ house, division: 'd1' })}
            />
          </View>
          <OpenHouse
            chart={chart}
            open={openHouse}
            division="d1"
            from={copy.chartTitle}
            onClose={() => setOpenHouse(null)}
          />
          <AbbreviationKey />

          <AtBirth chart={chart} />
          <Strengths chart={chart} />
          <RightNow timing={timing} />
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
  diagram: { alignSelf: 'center', padding: space.xs, borderRadius: radius.md, ...shadow },
  group: { gap: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
