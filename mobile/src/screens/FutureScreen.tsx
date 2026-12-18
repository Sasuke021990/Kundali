import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ForecastResult, NatalChartResult, TimingResult } from '../api/client';
import { copy } from '../copy';
import { leanFor } from '../domain/dayPlan';
import { loadDashas, type DashaMahadasha } from '../domain/dasha';
import { loadForecast } from '../domain/forecast';
import { readForecastDays } from '../domain/futureDay';
import { AREA_ORDER } from '../domain/rules/areas';
import { chartFacts } from '../domain/rules/facts';
import { areaVerdict } from '../domain/rules/verdict';
import { dateInZone } from '../domain/time';
import { useSelectedProfile, useServices } from '../services';
import { space } from '../theme/tokens';
import { Button } from '../ui/Button';
import { DaysAhead } from '../ui/DaysAhead';
import { FutureSummary } from '../ui/FutureSummary';
import { LifeChapters } from '../ui/LifeChapters';
import { ProfileSwitcher } from '../ui/ProfileSwitcher';
import { ShaniCard } from '../ui/ShaniCard';
import { Text } from '../ui/Text';

/**
 * What is ahead, as four cards: a summary, the coming days as a calendar,
 * the chapters of life, and Shani.
 *
 * The two loads are separate states filled by one effect, so a cycle with no
 * forecast still shows its chapters and a forecast with no cycle still shows
 * its days. Each missing half says what it needs rather than leaving a gap.
 *
 * Not shown, but kept in the code: the full chapter timeline (DashaTimeline),
 * the list of dates worth knowing (NotableDates) and the Saturn panel
 * (SaturnCycles). The calendar, Life chapters and Shani cards say what they
 * said, in plainer words.
 */
export function FutureScreen() {
  const { api, store } = useServices();
  const { selected } = useSelectedProfile();
  // Three states, not two: `null` cannot tell "still fetching" from "not on
  // the phone", and treating the first paint as the second told a reader on a
  // slow connection that nothing was cached while two calls were in flight.
  const [mahadashas, setMahadashas] = useState<DashaMahadasha[] | 'loading' | null>('loading');
  const [forecast, setForecast] = useState<ForecastResult | 'loading' | null>('loading');
  // The saved chart and Today's saved timing, for Reading's verdict on the area
  // a day leans towards. Both are on the phone already; without them the day
  // card names the house alone.
  // Counts taps on Refresh: a tab stays mounted, so nothing else would fetch again.
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState<{ chart: NatalChartResult; timing: TimingResult | null } | null>(null);

  useEffect(() => {
    if (!selected) return;
    let live = true;
    const now = new Date();
    setMahadashas('loading');
    setForecast('loading');
    void loadDashas({ api, store }, selected, now).then((answer) => {
      if (live) setMahadashas(answer);
    });
    void loadForecast({ api, store }, selected, now).then((answer) => {
      if (live) setForecast(answer);
    });
    setSaved(null);
    void Promise.all([
      store.getChart(selected.id),
      store.latestResult<TimingResult>(`timing:${selected.id}:`),
    ]).then(([chart, timing]) => {
      if (live && chart) setSaved({ chart: chart.value, timing: timing?.value ?? null });
    });
    return () => {
      live = false;
    };
  }, [api, store, selected, attempt]);

  // The birth place's own date: at 19:30 UTC it is already tomorrow in
  // Asia/Kolkata, and both the current chapter and a date's being past are
  // decided by comparing calendar days.
  const today = selected
    ? dateInZone(new Date().toISOString(), selected.place.timezone)
    : null;

  const ready = forecast !== 'loading' && forecast !== null ? forecast : null;

  const days = useMemo(() => (ready ? readForecastDays(ready) : null), [ready]);

  const verdicts = useMemo(() => {
    if (!saved) return null;
    const facts = chartFacts(saved.chart, saved.timing);
    return AREA_ORDER.map((id) => areaVerdict(id, facts));
  }, [saved]);

  if (!selected || !today) {
    return (
      <View testID="future" style={styles.list}>
        <Text tone="muted">{copy.futureNoProfile}</Text>
      </View>
    );
  }

  const refresh = (
    <Button title={copy.refresh} variant="secondary" onPress={() => setAttempt((count) => count + 1)} />
  );

  return (
    <View testID="future" style={styles.list}>
      <ProfileSwitcher />
      <Text variant="title">{copy.futureTitle}</Text>

      {mahadashas === 'loading' || forecast === 'loading' ? (
        <Text tone="muted">{copy.futureLoading}</Text>
      ) : null}

      {mahadashas === 'loading' ? null : mahadashas ? (
        <LifeChapters mahadashas={mahadashas} birthDate={selected.dob} today={today} />
      ) : (
        <Text tone="muted">{copy.futureNoCycle}</Text>
      )}
      {/* One Refresh for both fetches, under the first message that asks for it. */}
      {mahadashas === null && forecast !== 'loading' ? refresh : null}

      {ready ? (
        <FutureSummary today={today} days={days} cycles={ready.saturn_cycles} />
      ) : null}

      {days && days.length > 0 ? (
        <DaysAhead days={days} today={today} leanOf={(house) => leanFor(house, verdicts)} />
      ) : null}
      {forecast === 'loading' || ready ? null : (
        <Text tone="muted">{copy.futureNoForecast}</Text>
      )}
      {forecast === null && mahadashas !== null && mahadashas !== 'loading' ? refresh : null}

      {ready ? <ShaniCard cycles={ready.saturn_cycles} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
});
