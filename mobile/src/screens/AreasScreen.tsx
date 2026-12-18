import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ForecastResult, NatalChartResult, TimingResult } from '../api/client';
import { copy } from '../copy';
import { loadForecast } from '../domain/forecast';
import { summariseReading } from '../domain/readingSummary';
import { dateInZone } from '../domain/time';
import { AREA_ORDER, type AreaId } from '../domain/rules/areas';
import { chartFacts } from '../domain/rules/facts';
import { comingMarkers, liveLord, type LiveLord } from '../domain/rules/markers';
import { areaVerdict, rankAreas } from '../domain/rules/verdict';
import { useServices } from '../services';
import type { Profile } from '../store/store';
import { space } from '../theme/tokens';
import { AreaCard } from '../ui/AreaCard';
import { AreaTile } from '../ui/AreaTile';
import { FullSheet } from '../ui/FullSheet';
import { PlainHeading } from '../ui/PlainHeading';
import { Text } from '../ui/Text';
import { Tile } from '../ui/Tile';

export interface AreasScreenProps {
  profile: Profile;
  chart: NatalChartResult;
  /** The timing answer Today saved, for the period lords. Null if none is. */
  timing: TimingResult | null;
}

/**
 * The six life areas as a grid of tiles, strongest first, under a short
 * summary of all six in labelled lines. A tap opens an area over the whole
 * screen, with the rules behind it.
 *
 * The facts are derived once per chart: the families are pure and the
 * derivation is twelve houses and nine planets, so a memo on the saved chart
 * costs less than a cache whose invalidation could go stale.
 */
export function AreasScreen({ profile, chart, timing }: AreasScreenProps) {
  const { api, store } = useServices();
  const [forecast, setForecast] = useState<ForecastResult | null>(null);
  const [opened, setOpened] = useState<AreaId | null>(null);

  const facts = useMemo(() => chartFacts(chart, timing), [chart, timing]);

  // The birth place's own date, not the device's: at 19:30 UTC it is already
  // tomorrow in Asia/Kolkata, and a marker is dropped by comparing dates.
  const today = dateInZone(new Date().toISOString(), profile.place.timezone);

  useEffect(() => {
    let live = true;
    void loadForecast({ api, store }, profile, new Date()).then((answer) => {
      if (live) setForecast(answer);
    });
    return () => {
      live = false;
    };
  }, [api, store, profile]);

  const ranked = useMemo(
    () => rankAreas(AREA_ORDER.map((id) => areaVerdict(id, facts)), facts),
    [facts],
  );

  const live = useMemo(
    () => Object.fromEntries(ranked.map(({ area }) => [area, liveLord(area, facts)])),
    [ranked, facts],
  );

  const summary = summariseReading({ ranked, live, timed: timing !== null });

  // The day each running level hands over, which is the day it ends.
  const until = (lord: LiveLord | null): string | null =>
    lord
      ? (facts.periodChanges.find(
          (change) => change.level === (lord.level === 'now' ? 'mahadasha' : 'antardasha'),
        )?.date ?? null)
      : null;

  const open = ranked.find((verdict) => verdict.area === opened) ?? null;

  return (
    <View testID="areas" style={styles.list}>
      <Tile tone="lavender" large testID="reading-summary">
        <PlainHeading name={copy.readingSummaryName} />
        {summary.map((row) => (
          <View key={row.key} testID={`summary-${row.key}`} style={styles.line}>
            <Text variant="label">{row.label}</Text>
            <Text style={styles.value}>{row.text}</Text>
          </View>
        ))}
      </Tile>
      <View style={styles.grid}>
        {ranked.map((verdict) => (
          <AreaTile
            key={verdict.area}
            verdict={verdict}
            sex={profile.sex}
            live={live[verdict.area] !== null}
            onOpen={() => setOpened(verdict.area)}
          />
        ))}
      </View>
      <FullSheet
        visible={open !== null}
        onClose={() => setOpened(null)}
        backLabel={copy.areaBackLabel}
        testID="area-sheet"
      >
        {open ? (
          <AreaCard
            verdict={open}
            sex={profile.sex}
            live={live[open.area]}
            liveUntil={until(live[open.area])}
            coming={comingMarkers(open.area, facts, forecast, today)}
          />
        ) : null}
      </FullSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.lg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  line: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm, alignItems: 'baseline' },
  value: { flexShrink: 1 },
});
