import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { NatalChartResult, TimingResult } from '../api/client';
import { messageFor, type Failure } from '../api/failures';
import { copy, describe, fill, TARA } from '../copy';
import { withSavedChart } from '../domain/charts';
import {
  isObserver,
  observerFromDevice,
  observerFromPlace,
  type Observer,
} from '../domain/observer';
import { dateInZone, describeDob, describeTime, nowInZone } from '../domain/time';
import { summarise } from '../domain/summary';
import { loadToday, nextChange, wallClock, type TodayView } from '../domain/today';
import { PlacePicker } from '../places/PlacePicker';
import { useAppState, useSelectedProfile, useServices } from '../services';
import type { Profile } from '../store/store';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { DashaCard, type DashaCardProps } from '../ui/DashaCard';
import { LocationGate } from '../ui/LocationGate';
import { Notice } from '../ui/Notice';
import { dayVerdict, type DayVerdict } from '../domain/dayVerdict';
import { PanchangaCard } from '../ui/PanchangaCard';
import { PlainHeading } from '../ui/PlainHeading';
import { BAND_WORD, VerdictBand } from '../ui/VerdictBand';
import { ProfileSwitcher } from '../ui/ProfileSwitcher';
import { Screen } from '../ui/Screen';
import { Text } from '../ui/Text';
import { UpdateBanner } from '../ui/UpdateBanner';
import { activeWindow, WindowList } from '../ui/WindowList';

/** The phone's own position. Injected, so the screen itself needs no permission. */
export interface LocationPort {
  request(): Promise<'granted' | 'denied'>;
  current(): Promise<{ latitude: number; longitude: number }>;
}

export interface TodayScreenProps {
  locationPort: LocationPort;
  onAdd(): void;
}

/** A reading and whose it is; the card needs to know if that is the reader. */
type Dasha = Omit<DashaCardProps, 'isSelf'> & { profileId: string };

const OBSERVER_KEY = 'observer';

type Stage = 'loading' | 'gate' | 'picking' | 'ready';

export function TodayScreen({ locationPort, onAdd }: TodayScreenProps) {
  const { api, store } = useServices();
  const { selected, ownId } = useSelectedProfile();
  const { reportUpdateRequired } = useAppState();
  const [stage, setStage] = useState<Stage>('loading');
  const [observer, setObserver] = useState<Observer | null>(null);
  const [view, setView] = useState<TodayView | null>(null);
  const [timing, setTiming] = useState<TimingResult | null>(null);
  const [dasha, setDasha] = useState<Dasha | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((count) => count + 1), []);

  // The place last used, so a second launch goes straight to the day.
  useEffect(() => {
    let live = true;
    void store.getMeta(OBSERVER_KEY).then((raw) => {
      if (!live) return;
      const saved = parseObserver(raw);
      setObserver(saved);
      setStage(saved ? 'ready' : 'gate');
    });
    return () => {
      live = false;
    };
  }, [store]);

  const choose = useCallback(
    (next: Observer) => {
      setObserver(next);
      setView(null);
      setProblem(null);
      setStage('ready');
      void store.setMeta(OBSERVER_KEY, JSON.stringify(next));
    },
    [store],
  );

  const useMyLocation = useCallback(async () => {
    setProblem(null);
    if ((await locationPort.request()) !== 'granted') {
      setStage('picking');
      return;
    }
    const found = await observerFromDevice(api, await locationPort.current());
    if (isObserver(found)) choose(found);
    else setProblem(messageFor(found));
  }, [api, choose, locationPort]);

  useEffect(() => {
    if (!observer) return;
    let live = true;
    void loadToday(api, store, observer, new Date()).then((next) => {
      if (!live) return;
      setView(next);
      if (refusedBuild(viewFailure(next))) reportUpdateRequired();
    });
    return () => {
      live = false;
    };
  }, [api, store, observer, tick, reportUpdateRequired]);

  // The day on screen stops being right at the next window edge, the next
  // sunrise, or midnight, when the date it is named for turns over.
  useEffect(() => {
    if (!view || !observer) return;
    const at = nextChange(view, new Date(), observer.timezone);
    if (!at) return;
    const timer = setTimeout(reload, Math.max(at.getTime() - Date.now(), 0));
    return () => clearTimeout(timer);
  }, [view, observer, reload]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => subscription.remove();
  }, [reload]);

  useEffect(() => {
    const profile = selected;
    if (!profile) {
      setDasha(null);
      setTiming(null);
      return;
    }
    let live = true;
    void (async () => {
      // The dasha is the birth chart's own clock, not the one the reader is on.
      const birthNow = nowInZone(profile.place.timezone, new Date());
      const saved = await store.getChart(profile.id);
      const answer = await withSavedChart(api, store, profile, (chart) =>
        api.timing({
          natal_chart: chart,
          target_date: birthNow.date,
          target_time: birthNow.time,
        }),
      );
      if (answer.ok) {
        await store.putResult(
          `timing:${profile.id}:${birthNow.date}`,
          answer.data,
          answer.versions,
          profile.id,
        );
        if (live) {
          setDasha(
            toDasha(
              profile,
              answer.data,
              null,
              saved?.value ?? null,
            ),
          );
          setTiming(answer.data);
        }
        return;
      }
      const kept = await store.latestResult<TimingResult>(`timing:${profile.id}:`);
      if (!live) return;
      if (refusedBuild(answer.failure)) reportUpdateRequired();
      setTiming(kept?.value ?? null);
      setDasha(
        kept
          ? toDasha(
              profile,
              kept.value,
              dateInZone(kept.savedAt, profile.place.timezone),
              saved?.value ?? null,
            )
          : null,
      );
    })();
    return () => {
      live = false;
    };
  }, [api, store, selected, tick, reportUpdateRequired]);

  if (stage === 'loading') {
    return (
      <Screen title="Today">
        <Text tone="muted">{copy.todayLoading}</Text>
      </Screen>
    );
  }

  if (stage === 'picking') {
    return (
      <Screen title="Today">
        <PlacePicker api={api} onPick={(place) => choose(observerFromPlace(place))} />
      </Screen>
    );
  }

  if (stage === 'gate' || !observer) {
    return (
      <Screen title="Today">
        {problem ? <Notice kind="warning" message={problem} /> : null}
        <LocationGate
          onUseLocation={() => void useMyLocation()}
          onChoosePlace={() => setStage('picking')}
        />
      </Screen>
    );
  }

  const now = new Date();
  const running = view && (view.kind === 'live' || view.kind === 'cached') ? view.day : null;
  const coming = view?.kind === 'live' ? view.coming : null;
  // Before sunrise the windows that matter are the coming day's, not the ones
  // left over from the day that is ending.
  const windows = (coming ?? running)?.inauspicious_windows ?? null;
  const active = windows ? activeWindow(windows, now) : null;
  const expired = view?.kind === 'cached' && !view.current ? view.day : null;
  // Before sunrise the day being judged is the coming one, same as the windows.
  const judged = coming ?? running;
  const verdict = judged ? dayVerdict(judged, timing, now) : null;

  return (
    <Screen title="Today">
      <UpdateBanner />
      {active ? (
        <Notice
          kind="warning"
          message={fill(copy.todayWindowNow, {
            window: active.name,
            time: describeTime(wallClock(active.end).time),
          })}
        />
      ) : null}
      {view?.kind === 'no-sunrise' ? <Notice message={copy.noSunrise} /> : null}
      {view?.kind === 'failed' ? <Notice kind="warning" message={messageFor(view.failure)} /> : null}
      {expired ? (
        <Notice
          message={fill(copy.todayOld, {
            date: describeDob(wallClock(expired.solar_day.sunrise).date),
          })}
        />
      ) : null}
      {view?.kind === 'cached' && view.current ? <Notice message={messageFor(view.failure)} /> : null}
      {view?.kind === 'cached' || view?.kind === 'failed' ? (
        <Button title={copy.todayRetry} variant="secondary" onPress={reload} />
      ) : null}
      {!view ? <Text tone="muted">{copy.todayLoading}</Text> : null}

      <ProfileSwitcher />

      {judged && verdict && !expired ? (
        <Card testID="day-summary">
          <PlainHeading name={copy.todaySummaryName} />
          <Text>
            {summarise({
              verdict: BAND_WORD[verdict.band],
              chapter: dasha
                ? {
                    lord: dasha.levels.chapter.lord,
                    name: dasha.name,
                    isSelf: dasha.profileId === ownId,
                  }
                : null,
              dayLord: judged.solar_day.day_lord,
              tithi: judged.attributes.tithi.name,
              nakshatra: judged.attributes.nakshatra.name,
              yoga: judged.attributes.yoga.name,
              karana: judged.attributes.karana.name,
            })}
          </Text>
        </Card>
      ) : null}
      {verdict ? (
        <VerdictBand
          verdict={verdict}
          partial={selected === null}
          means={verdictMeans(verdict, timing)}
          past={expired !== null}
        />
      ) : null}
      {dasha ? <DashaCard {...dasha} isSelf={dasha.profileId === ownId} /> : null}
      {selected ? null : <Button title={copy.todayAddProfile} onPress={onAdd} />}

      {view?.kind === 'live' && view.beforeSunrise ? (
        <Notice message={copy.beforeSunrise} />
      ) : null}
      {coming ? (
        <PanchangaCard day={coming} heading={copy.todayComingDay} testID="day-coming" />
      ) : null}
      {running ? (
        <PanchangaCard
          day={running}
          instant={view?.kind === 'live' ? view.now : null}
          heading={copy.todayRunningDay}
          testID="day-running"
        />
      ) : null}
      {windows ? <WindowList windows={windows} now={now} /> : null}

      <Button title={copy.todayChangePlace} variant="quiet" onPress={() => setStage('picking')} />
    </Screen>
  );
}

/** The server's three levels, widest first, in the words the card uses for them. */
const LEVEL_NAME = {
  mahadasha: 'chapter',
  antardasha: 'period',
  pratyantardasha: 'stretch',
} as const;

/**
 * The card's content from one timing answer and the chart already on the phone.
 *
 * The next change is the soonest boundary ahead, and it carries the level it
 * came from: its date printed under the chapter's name once read as the chapter
 * ending seven years early. The last stretch of a period ends on the day the
 * period does, so where levels share the date it is the widest one that is said
 * to change.
 */
function toDasha(
  profile: Profile,
  timing: TimingResult,
  savedOn: string | null,
  chart: NatalChartResult | null,
): Dasha {
  const dasha = timing.active_dasha;
  const periods = dasha.periods ?? null;
  const nextLords = dasha.next_lords ?? null;
  const soonest = (['mahadasha', 'antardasha', 'pratyantardasha'] as const)
    .filter((level) => periods?.[level] !== undefined && nextLords?.[level] !== undefined)
    // Strictly sooner, so a tie stays with the wider level already held. The
    // dates are YYYY-MM-DD, which sort as text.
    .reduce<keyof typeof LEVEL_NAME | null>(
      (held, level) =>
        held === null || periods![level]!.end < periods![held]!.end ? level : held,
      null,
    );
  const levelOf = (name: keyof typeof LEVEL_NAME) => ({
    lord: dasha[name],
    end: periods?.[name]?.end ?? null,
  });
  return {
    profileId: profile.id,
    name: profile.name,
    savedOn,
    levels: {
      chapter: levelOf('mahadasha'),
      period: levelOf('antardasha'),
      stretch: levelOf('pratyantardasha'),
    },
    dignity: chart?.planets[dasha.mahadasha]?.dignity ?? null,
    nextChange:
      soonest && periods && nextLords
        ? {
            date: periods[soonest]!.end,
            planet: nextLords[soonest]!,
            level: LEVEL_NAME[soonest],
          }
        : null,
  };
}

/**
 * What the deciding row's own value means, where there is a sentence for it.
 *
 * Only the star rows carry a value of their own; the rest are conditions, not
 * vocabulary, and the glossary line already explains them.
 */
function verdictMeans(verdict: DayVerdict, timing: TimingResult | null): string | null {
  if (verdict.reason !== 'tara' || !timing) return null;
  return describe(TARA, timing.daily_lunar_trigger.tara_bala);
}

/** True when the server has told this build it is too old to talk to it. */
function refusedBuild(failure: Failure | null): boolean {
  return failure !== null && failure.kind === 'api' && failure.code === 'UPDATE_REQUIRED';
}

/** What went wrong, for the views that carry a failure. */
function viewFailure(view: TodayView): Failure | null {
  return view.kind === 'cached' || view.kind === 'failed' ? view.failure : null;
}

function parseObserver(raw: string | null): Observer | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Observer;
    return typeof parsed?.timezone === 'string' ? parsed : null;
  } catch {
    return null;
  }
}
