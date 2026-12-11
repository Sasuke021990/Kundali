import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ForecastResult, NatalChartResult, TimingResult } from '../api/client';
import { copy } from '../copy';
import { loadForecast } from '../domain/forecast';
import { dateInZone } from '../domain/time';
import { AREA_ORDER } from '../domain/rules/areas';
import { chartFacts } from '../domain/rules/facts';
import { comingMarkers, liveMarker } from '../domain/rules/markers';
import { areaVerdict, rankAreas } from '../domain/rules/verdict';
import { useServices } from '../services';
import type { Profile } from '../store/store';
import { space } from '../theme/tokens';
import { AreaCard } from '../ui/AreaCard';
import { Text } from '../ui/Text';

export interface AreasScreenProps {
  profile: Profile;
  chart: NatalChartResult;
  /** The timing answer Today saved, for the period lords. Null if none is. */
  timing: TimingResult | null;
}

/**
 * The five life areas, ranked, each with the rules behind it.
 *
 * The facts are derived once per chart: the families are pure and the
 * derivation is twelve houses and nine planets, so a memo on the saved chart
 * costs less than a cache whose invalidation could go stale.
 */
export function AreasScreen({ profile, chart, timing }: AreasScreenProps) {
  const { api, store } = useServices();
  const [forecast, setForecast] = useState<ForecastResult | null>(null);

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

  return (
    <View testID="areas" style={styles.list}>
      <Text variant="title">{copy.chartTabAreas}</Text>
      {ranked.map((verdict, index) => (
        <AreaCard
          key={verdict.area}
          verdict={verdict}
          rank={index + 1}
          of={ranked.length}
          live={liveMarker(verdict.area, facts)}
          coming={comingMarkers(verdict.area, facts, forecast, today)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
});
