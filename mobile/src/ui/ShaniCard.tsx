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
  /** One line of what tradition sees in it, and how long it lasts. */
  short: string;
  of: (cycles: Cycles) => CycleState;
}

/**
 * Sade Sati first: it is the one a reader has heard of and the one they ask
 * about. Each pass gets two statements, as Life chapters does: whether it is
 * running or when the next one starts, and one line of what tradition sees
 * in it. What each name means, and how it is counted, waits behind its word.
 */
const CYCLES: readonly Cycle[] = [
  {
    term: 'sadeSati',
    label: copy.futureSadeSati,
    short: copy.futureSadeSatiShort,
    of: (c) => ({
      active: c.sade_sati.is_active,
      next: c.sade_sati.next_cycle_start ?? c.sade_sati.next_ingress_date ?? null,
      phase: c.sade_sati.current_phase ?? null,
    }),
  },
  {
    term: 'ashtamaShani',
    label: copy.futureAshtamaShani,
    short: copy.futureAshtamaShort,
    of: (c) => ({
      active: c.ashtama_shani.is_active,
      next: c.ashtama_shani.next_occurrence ?? c.ashtama_shani.next_ingress_date ?? null,
      phase: null,
    }),
  },
  {
    term: 'kantakaShani',
    label: copy.futureKantakaShani,
    short: copy.futureKantakaShort,
    of: (c) => ({
      active: c.kantaka_shani.is_active,
      next: c.kantaka_shani.next_occurrence ?? c.kantaka_shani.next_ingress_date ?? null,
      phase: null,
    }),
  },
];

export function ShaniCard({ cycles }: { cycles: Cycles }) {
  return (
    <Card testID="shani-card">
      <PlainHeading name={copy.futureShaniName} />
      <Text variant="label">{fill(copy.futureShaniNow, { sign: RASHI[cycles.saturn.sign] })}</Text>
      {CYCLES.map(({ term, label, short, of }) => (
        <View key={term} testID={`cycle-${term}`} style={styles.cycle}>
          <View style={styles.term}>
            <Term name={term}>{label}</Term>
          </View>
          <Text variant="label">{status(of(cycles))}</Text>
          <Text>{short}</Text>
        </View>
      ))}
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
  cycle: { gap: space.xs, marginTop: space.sm },
  term: { flexDirection: 'row' },
});
