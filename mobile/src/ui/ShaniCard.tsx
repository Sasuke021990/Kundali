import { StyleSheet, View } from 'react-native';

import type { ForecastResult } from '../api/client';
import { copy, fill, RASHI, SADE_SATI_PHASE_LABEL } from '../copy';
import type { GlossaryKey } from '../copy/glossary';
import type { SadeSatiPhase } from '../copy/values';
import { dayOf } from '../domain/dasha';
import { describeDob } from '../domain/time';
import { space } from '../theme/tokens';
import { Card } from './Card';
import { PlainHeading } from './PlainHeading';
import { Term } from './Term';
import { Text } from './Text';

type Cycles = ForecastResult['saturn_cycles'];

interface CycleState {
  active: boolean;
  next: string | null;
  phase: SadeSatiPhase | null;
}

interface Cycle {
  term: GlossaryKey;
  label: string;
  what: string;
  tradition: string;
  of: (cycles: Cycles) => CycleState;
  /** The signs this chart's cycle falls in, and for Sade Sati the last one. */
  chart: (cycles: Cycles, today: CycleState) => (string | null)[];
}

/**
 * Sade Sati first: it is the one a reader has heard of and the one they ask
 * about. Each says whether it is running or when the next one starts, what
 * it is, what tradition reads in it, and where it falls in this chart - all
 * in plain words, with nothing behind a tap.
 *
 * Kantaka Shani is worded as the engine counts it: Shani in the fourth sign
 * from the Chandra sign or from the rising sign (`saturn_cycles.py`).
 */
const CYCLES: readonly Cycle[] = [
  {
    term: 'sadeSati',
    label: copy.futureSadeSati,
    what: copy.futureSadeSatiWhat,
    tradition: copy.futureSadeSatiTradition,
    of: (c) => ({
      active: c.sade_sati.is_active,
      next: c.sade_sati.next_cycle_start ?? c.sade_sati.next_ingress_date ?? null,
      phase: c.sade_sati.current_phase ?? null,
    }),
    chart: (c, state) => {
      const { rising, peak, setting } = c.sade_sati.signs;
      const history = c.sade_sati.cycle_history;
      const last =
        !state.active && history.length > 0
          ? fill(copy.futureSadeSatiLast, {
              start: describeDob(dayOf(history.map((p) => p.start).sort()[0]!)),
              end: describeDob(dayOf(history.map((p) => p.end).sort()[history.length - 1]!)),
            })
          : null;
      return [
        fill(copy.futureSadeSatiSigns, { rising: RASHI[rising], peak: RASHI[peak], setting: RASHI[setting] }),
        last,
      ];
    },
  },
  {
    term: 'ashtamaShani',
    label: copy.futureAshtamaShani,
    what: copy.futureAshtamaWhat,
    tradition: copy.futureAshtamaTradition,
    of: (c) => ({
      active: c.ashtama_shani.is_active,
      next: c.ashtama_shani.next_occurrence ?? c.ashtama_shani.next_ingress_date ?? null,
      phase: null,
    }),
    chart: (c) => [fill(copy.futureAshtamaSign, { sign: RASHI[c.ashtama_shani.sign] })],
  },
  {
    term: 'kantakaShani',
    label: copy.futureKantakaShani,
    what: copy.futureKantakaWhat,
    tradition: copy.futureKantakaTradition,
    of: (c) => ({
      active: c.kantaka_shani.is_active,
      next: c.kantaka_shani.next_occurrence ?? c.kantaka_shani.next_ingress_date ?? null,
      phase: null,
    }),
    chart: (c) => [
      fill(copy.futureKantakaSign, {
        moon: RASHI[c.kantaka_shani.moon_kantaka_sign],
        lagna: RASHI[c.kantaka_shani.lagna_kantaka_sign],
      }),
    ],
  },
];

export function ShaniCard({ cycles }: { cycles: Cycles }) {
  return (
    <Card testID="shani-card">
      <PlainHeading name={copy.futureShaniName} />
      <Text variant="label">{fill(copy.futureShaniNow, { sign: RASHI[cycles.saturn.sign] })}</Text>
      <Text>{copy.futureShaniPace}</Text>
      {CYCLES.map(({ term, label, what, tradition, of, chart }) => {
        const state = of(cycles);
        return (
          <View key={term} testID={`cycle-${term}`} style={styles.cycle}>
            <View style={styles.term}>
              <Term name={term}>{label}</Term>
            </View>
            <Text variant="label">{status(state)}</Text>
            <Text>{what}</Text>
            <Text>{tradition}</Text>
            {chart(cycles, state)
              .filter((line): line is string => line !== null)
              .map((line) => (
                <Text key={line} tone="muted">
                  {line}
                </Text>
              ))}
          </View>
        );
      })}
    </Card>
  );
}

function status(state: CycleState): string {
  if (state.active) {
    return state.phase
      ? fill(copy.futureCyclePhase, { phase: SADE_SATI_PHASE_LABEL[state.phase].toLowerCase() })
      : copy.futureCycleRunning;
  }
  return state.next ? fill(copy.futureCycleNext, { date: describeDob(dayOf(state.next)) }) : copy.futureCycleNone;
}

const styles = StyleSheet.create({
  cycle: { gap: space.xs, marginTop: space.md },
  term: { flexDirection: 'row' },
});
