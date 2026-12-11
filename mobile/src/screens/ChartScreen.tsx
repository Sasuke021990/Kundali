import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { NatalChartResult, TimingResult } from '../api/client';
import { messageFor } from '../api/failures';
import { AbbreviationKey } from '../charts/AbbreviationKey';
import { AshtakavargaTable } from '../charts/AshtakavargaTable';
import { exactTimeMatters } from '../charts/exactTime';
import { HouseSheet } from '../charts/HouseSheet';
import { chartModel, type ChartHouse, type Division } from '../charts/model';
import { NorthIndianChart } from '../charts/NorthIndianChart';
import { PlanetTable } from '../charts/PlanetTable';
import { AreasScreen } from './AreasScreen';
import { SouthIndianChart } from '../charts/SouthIndianChart';
import { copy, fill } from '../copy';
import { isStale, refreshChart } from '../domain/charts';
import { dateInZone, describeDob } from '../domain/time';
import { transitsStillCurrent } from '../domain/today';
import { useAppState, useSelectedProfile, useServices } from '../services';
import { space } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { ProfileSwitcher } from '../ui/ProfileSwitcher';
import { Screen } from '../ui/Screen';
import { Text } from '../ui/Text';
import { UpdateBanner } from '../ui/UpdateBanner';

export type ChartStyle = 'north' | 'south';
type Tab = 'chart' | 'navamsha' | 'ashtakavarga' | 'areas';

export interface ChartScreenProps {
  onAdd(): void;
  /** Width of the drawing in points. */
  size?: number;
}

const DEFAULT_SIZE = 320;
const STYLE_KEY = 'chart_style';

/** The crossing planets Today saved, and the day they were worked out. */
interface Crossing {
  rows: NonNullable<TimingResult['ashtakavarga']['transit_filter_status']>;
  savedOn: string;
}

interface Loaded {
  chart: NatalChartResult;
  savedAt: string;
}

export function ChartScreen({ onAdd, size = DEFAULT_SIZE }: ChartScreenProps) {
  const { api, store } = useServices();
  const { selected } = useSelectedProfile();
  const { versions, reportUpdateRequired } = useAppState();
  const [style, setStyle] = useState<ChartStyle>('north');
  const [tab, setTab] = useState<Tab>('chart');
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [changed, setChanged] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [notRefreshed, setNotRefreshed] = useState(false);
  const [openHouse, setOpenHouse] = useState<number | null>(null);
  // Today saves this; the Chart tab makes no call of its own for it.
  const [transits, setTransits] = useState<Crossing | null>(null);
  // The same saved answer, kept whole: the period lords are good for years
  // even once the crossing planets below are too old to call "now".
  const [timing, setTiming] = useState<TimingResult | null>(null);

  useEffect(() => {
    void store.getMeta(STYLE_KEY).then((saved) => {
      if (saved === 'south' || saved === 'north') setStyle(saved);
    });
  }, [store]);

  useEffect(() => {
    const profile = selected;
    if (!profile) {
      setTransits(null);
      setTiming(null);
      return;
    }
    let live = true;
    void store.latestResult<TimingResult>(`timing:${profile.id}:`).then((kept) => {
      if (!live) return;
      setTiming(kept?.value ?? null);
      const rows = kept?.value.ashtakavarga.transit_filter_status ?? null;
      // Too old to call "now": a slow planet may have changed sign since.
      if (!kept || !rows || !transitsStillCurrent(kept.savedAt, new Date())) {
        setTransits(null);
        return;
      }
      setTransits({ rows, savedOn: dateInZone(kept.savedAt, profile.place.timezone) });
    });
    return () => {
      live = false;
    };
  }, [store, selected]);

  useEffect(() => {
    let live = true;
    setLoaded(null);
    setChanged(false);
    setProblem(null);
    setNotRefreshed(false);
    setOpenHouse(null);
    const profile = selected;
    if (!profile) return;

    void (async () => {
      const saved = await store.getChart(profile.id);
      if (!live) return;
      if (saved) setLoaded({ chart: saved.value, savedAt: saved.savedAt });

      // Nothing saved, or saved under machinery the server has moved past.
      const needed = !saved || (versions !== null && isStale(saved.versions, versions));
      if (!needed) return;

      const result = await refreshChart(api, store, profile);
      if (!live) return;
      if (result.kind === 'kept') {
        if (result.failure.kind === 'api' && result.failure.code === 'UPDATE_REQUIRED') {
          reportUpdateRequired();
        }
        if (saved) setNotRefreshed(true);
        else setProblem(messageFor(result.failure));
        return;
      }
      const fresh = await store.getChart(profile.id);
      if (!live || !fresh) return;
      setLoaded({ chart: fresh.value, savedAt: fresh.savedAt });
      if (saved && result.changed) setChanged(true);
    })();

    return () => {
      live = false;
    };
    // `selected` is a new object after every reload, so an edit to the birth
    // details re-reads the chart rather than leaving the old one on screen.
  }, [api, store, selected, versions, reportUpdateRequired]);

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

  const division: Division = tab === 'navamsha' ? 'd9' : 'd1';
  const chart = loaded?.chart ?? null;
  const model = chart && tab !== 'ashtakavarga' ? chartModel(chart, division) : null;
  const house: ChartHouse | null =
    model && openHouse !== null ? (model.houses[openHouse - 1] ?? null) : null;

  return (
    <Screen title="Chart">
      <UpdateBanner />
      <ProfileSwitcher />

      <View style={styles.row}>
        <Tabs tab={tab} onChange={setTab} />
      </View>

      {tab === 'ashtakavarga' ? null : (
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
      )}

      {problem ? <Notice kind="warning" message={problem} /> : null}
      {changed ? <Notice message={copy.chartChanged} /> : null}
      {notRefreshed && loaded ? (
        <Notice
          message={fill(copy.chartCalculatedOn, {
            date: describeDob(dateInZone(loaded.savedAt, selected.place.timezone)),
          })}
        />
      ) : null}
      {chart && exactTimeMatters(chart, division) && tab !== 'ashtakavarga' ? (
        <Notice message={copy.timeNote} />
      ) : null}
      {!chart && !problem ? <Text tone="muted">{copy.chartLoading}</Text> : null}

      {model && style === 'north' ? (
        <NorthIndianChart model={model} size={size} onPressHouse={setOpenHouse} />
      ) : null}
      {model && style === 'south' ? (
        <SouthIndianChart model={model} size={size} onPressHouse={setOpenHouse} />
      ) : null}
      {house ? <HouseSheet house={house} onClose={() => setOpenHouse(null)} /> : null}

      {chart && tab === 'ashtakavarga' ? (
        <AshtakavargaTable
          ashtakavarga={chart.ashtakavarga}
          transits={transits?.rows ?? null}
          transitsOn={transits?.savedOn ?? null}
        />
      ) : null}
      {chart && tab === 'chart' ? <PlanetTable chart={chart} /> : null}
      {chart && selected && tab === 'areas' ? (
        <AreasScreen profile={selected} chart={chart} timing={timing} />
      ) : null}
      {chart && tab !== 'ashtakavarga' ? <AbbreviationKey /> : null}
    </Screen>
  );
}

function Tabs({ tab, onChange }: { tab: Tab; onChange(next: Tab): void }) {
  const titles: [Tab, string][] = [
    ['chart', copy.chartTabChart],
    ['navamsha', copy.chartTabNavamsha],
    ['ashtakavarga', copy.chartTabAshtakavarga],
    ['areas', copy.chartTabAreas],
  ];
  return (
    <>
      {titles.map(([value, title]) => (
        <Button
          key={value}
          title={title}
          variant={tab === value ? 'primary' : 'secondary'}
          onPress={() => onChange(value)}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
