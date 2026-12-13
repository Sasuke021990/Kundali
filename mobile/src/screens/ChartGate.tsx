import { type ReactNode, useEffect, useState } from 'react';

import type { NatalChartResult, TimingResult } from '../api/client';
import { messageFor } from '../api/failures';
import { copy, fill } from '../copy';
import { isStale, refreshChart } from '../domain/charts';
import { dateInZone, describeDob } from '../domain/time';
import { transitsStillCurrent } from '../domain/today';
import { useAppState, useSelectedProfile, useServices } from '../services';
import type { Profile } from '../store/store';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { ProfileSwitcher } from '../ui/ProfileSwitcher';
import { Screen } from '../ui/Screen';
import { Text } from '../ui/Text';
import { UpdateBanner } from '../ui/UpdateBanner';

/** The crossing planets Today saved, and the day they were worked out. */
export interface Crossing {
  rows: NonNullable<TimingResult['ashtakavarga']['transit_filter_status']>;
  savedOn: string;
}

export interface Resolved {
  profile: Profile;
  chart: NatalChartResult;
  /** The timing answer Today saved, for the period lords. Null if none is. */
  timing: TimingResult | null;
  /** Null once the saved crossings are too old to call "now". */
  transits: Crossing | null;
}

export interface ChartGateProps {
  title: string;
  onAdd: () => void;
  children: (resolved: Resolved) => ReactNode;
}

/**
 * Everything two tabs need before they can show anything of a chart.
 *
 * The Reading tab and the Chart tab both start from the same three questions -
 * whose chart, is one saved, how old is it - and both have to answer the same
 * way when the answer is "none yet" or "only an old one". That shell lived
 * inside the chart screen while the areas were a sub-tab of it; lifting the
 * areas out would have left it in two places, so it lives here instead and is
 * read from both.
 *
 * It makes one call of its own, and only when the saved chart is missing or was
 * worked out under machinery the server has since moved past. The timing answer
 * it hands on is Today's: neither tab asks for it.
 */
export function ChartGate({ title, onAdd, children }: ChartGateProps) {
  const { api, store } = useServices();
  const { selected } = useSelectedProfile();
  const { versions, reportUpdateRequired } = useAppState();
  const [loaded, setLoaded] = useState<{ chart: NatalChartResult; savedAt: string } | null>(null);
  const [changed, setChanged] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [notRefreshed, setNotRefreshed] = useState(false);
  const [transits, setTransits] = useState<Crossing | null>(null);
  // The same saved answer, kept whole: the period lords are good for years
  // even once the crossing planets are too old to call "now".
  const [timing, setTiming] = useState<TimingResult | null>(null);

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

  if (!selected) {
    return (
      <Screen title={title}>
        <Text tone="muted">{copy.chartNone}</Text>
        <Button title={copy.profileAdd} onPress={onAdd} />
      </Screen>
    );
  }

  const chart = loaded?.chart ?? null;

  return (
    <Screen title={title}>
      <UpdateBanner />
      <ProfileSwitcher />

      {problem ? <Notice kind="warning" message={problem} /> : null}
      {changed ? <Notice message={copy.chartChanged} /> : null}
      {notRefreshed && loaded ? (
        <Notice
          message={fill(copy.chartCalculatedOn, {
            date: describeDob(dateInZone(loaded.savedAt, selected.place.timezone)),
          })}
        />
      ) : null}
      {!chart && !problem ? <Text tone="muted">{copy.chartLoading}</Text> : null}

      {chart ? children({ profile: selected, chart, timing, transits }) : null}
    </Screen>
  );
}
