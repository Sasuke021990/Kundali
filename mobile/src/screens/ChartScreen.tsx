import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { NatalChartResult } from '../api/client';
import { messageFor } from '../api/failures';
import { AbbreviationKey } from '../charts/AbbreviationKey';
import { HouseSheet } from '../charts/HouseSheet';
import { chartModel, type ChartHouse } from '../charts/model';
import { NorthIndianChart } from '../charts/NorthIndianChart';
import { PlanetTable } from '../charts/PlanetTable';
import { SouthIndianChart } from '../charts/SouthIndianChart';
import { copy } from '../copy';
import { refreshChart } from '../domain/charts';
import { useSelectedProfile, useServices } from '../services';
import { space } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { ProfileSwitcher } from '../ui/ProfileSwitcher';
import { Screen } from '../ui/Screen';
import { Text } from '../ui/Text';

export type ChartStyle = 'north' | 'south';

export interface ChartScreenProps {
  onAdd(): void;
  /** Width of the drawing in points. */
  size?: number;
}

const DEFAULT_SIZE = 320;
const STYLE_KEY = 'chart_style';

export function ChartScreen({ onAdd, size = DEFAULT_SIZE }: ChartScreenProps) {
  const { api, store } = useServices();
  const { selected } = useSelectedProfile();
  const [style, setStyle] = useState<ChartStyle>('north');
  const [chart, setChart] = useState<NatalChartResult | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [openHouse, setOpenHouse] = useState<number | null>(null);

  useEffect(() => {
    void store.getMeta(STYLE_KEY).then((saved) => {
      if (saved === 'south' || saved === 'north') setStyle(saved);
    });
  }, [store]);

  useEffect(() => {
    let live = true;
    setChart(null);
    setOpenHouse(null);
    setProblem(null);
    if (!selected) return;
    void (async () => {
      const saved = await store.getChart(selected.id);
      if (!live) return;
      if (saved) {
        setChart(saved.value);
        return;
      }
      // Nothing saved for this profile yet, so it has to be worked out.
      const built = await refreshChart(api, store, selected);
      if (!live) return;
      if (built.kind === 'kept') {
        setProblem(messageFor(built.failure));
        return;
      }
      const stored = await store.getChart(selected.id);
      if (live && stored) setChart(stored.value);
    })();
    return () => {
      live = false;
    };
    // `selected` is a new object after every reload, so an edit to the birth
    // details re-reads the chart rather than leaving the old one on screen.
  }, [api, store, selected]);

  const choose = useCallback(
    async (next: ChartStyle) => {
      setStyle(next);
      await store.setMeta(STYLE_KEY, next);
    },
    [store],
  );

  if (!selected) {
    return (
      <Screen title="Chart">
        <Text tone="muted">{copy.chartNone}</Text>
        <Button title={copy.profileAdd} onPress={onAdd} />
      </Screen>
    );
  }

  const model = chart ? chartModel(chart, 'd1') : null;
  const house: ChartHouse | null =
    model && openHouse !== null ? (model.houses[openHouse - 1] ?? null) : null;

  return (
    <Screen title="Chart">
      <ProfileSwitcher />

      <View style={styles.styles}>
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

      {problem ? <Notice kind="warning" message={problem} /> : null}
      {!model ? <Text tone="muted">{problem ? '' : copy.chartLoading}</Text> : null}

      {model && style === 'north' ? (
        <NorthIndianChart model={model} size={size} onPressHouse={setOpenHouse} />
      ) : null}
      {model && style === 'south' ? (
        <SouthIndianChart model={model} size={size} onPressHouse={setOpenHouse} />
      ) : null}

      {house ? <HouseSheet house={house} onClose={() => setOpenHouse(null)} /> : null}

      {chart ? <PlanetTable chart={chart} /> : null}
      {chart ? <AbbreviationKey /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  styles: { gap: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
