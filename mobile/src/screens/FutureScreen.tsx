import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { ForecastResult } from '../api/client';
import { copy } from '../copy';
import { loadDashas, type DashaMahadasha } from '../domain/dasha';
import { loadForecast } from '../domain/forecast';
import { notableDates } from '../domain/future';
import { dateInZone } from '../domain/time';
import { useSelectedProfile, useServices } from '../services';
import { space } from '../theme/tokens';
import { DashaTimeline } from '../ui/DashaTimeline';
import { NotableDates } from '../ui/NotableDates';
import { ProfileSwitcher } from '../ui/ProfileSwitcher';
import { SaturnCycles } from '../ui/SaturnCycles';
import { Text } from '../ui/Text';

/**
 * What is ahead: the chapters of the life, the dates worth knowing in the next
 * three months, and the three named Saturn transits.
 *
 * The two loads are separate states filled by one effect, so a cycle with no
 * forecast still shows its timeline and a forecast with no cycle still shows
 * its dates. Each missing half says what it needs rather than leaving a gap.
 */
export function FutureScreen() {
  const { api, store } = useServices();
  const { selected } = useSelectedProfile();
  // Three states, not two: `null` cannot tell "still fetching" from "not on
  // the phone", and treating the first paint as the second told a reader on a
  // slow connection that nothing was cached while two calls were in flight.
  const [mahadashas, setMahadashas] = useState<DashaMahadasha[] | 'loading' | null>('loading');
  const [forecast, setForecast] = useState<ForecastResult | 'loading' | null>('loading');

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
    return () => {
      live = false;
    };
  }, [api, store, selected]);

  // The birth place's own date: at 19:30 UTC it is already tomorrow in
  // Asia/Kolkata, and both the current chapter and a date's being past are
  // decided by comparing calendar days.
  const today = selected
    ? dateInZone(new Date().toISOString(), selected.place.timezone)
    : null;

  const ready = forecast !== 'loading' && forecast !== null ? forecast : null;

  const notable = useMemo(
    () => (ready && today ? notableDates(ready, today) : null),
    [ready, today],
  );

  /** The last day the forecast covers, so a quiet stretch is worded honestly. */
  const through = ready?.timeline[ready.timeline.length - 1]?.date ?? null;

  if (!selected || !today) {
    return (
      <View testID="future" style={styles.list}>
        <Text tone="muted">{copy.futureNoProfile}</Text>
      </View>
    );
  }

  return (
    <View testID="future" style={styles.list}>
      <ProfileSwitcher />
      <Text variant="title">{copy.futureTitle}</Text>

      {mahadashas === 'loading' || forecast === 'loading' ? (
        <Text tone="muted">{copy.futureLoading}</Text>
      ) : null}

      {mahadashas === 'loading' ? null : mahadashas ? (
        <DashaTimeline mahadashas={mahadashas} birthDate={selected.dob} today={today} />
      ) : (
        <Text tone="muted">{copy.futureNoCycle}</Text>
      )}

      {notable && through ? <NotableDates entries={notable} through={through} /> : null}
      {ready ? <SaturnCycles cycles={ready.saturn_cycles} /> : null}
      {forecast === 'loading' || ready ? null : (
        <Text tone="muted">{copy.futureNoForecast}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.md },
});
