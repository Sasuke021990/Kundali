import { StyleSheet, View } from 'react-native';

import type { ForecastResult } from '../api/client';
import { copy, fill } from '../copy';
import type { GlossaryKey } from '../copy/glossary';
import { SADE_SATI_PHASE_LABEL } from '../copy/values';
import type { SadeSatiPhase } from '../copy/values';
import { dayOf } from '../domain/dasha';
import { describeDob } from '../domain/time';
import { space } from '../theme/tokens';
import { Card } from './Card';
import { Term } from './Term';
import { Text } from './Text';

type Cycles = ForecastResult['saturn_cycles'];

export interface SaturnCyclesProps {
  cycles: Cycles;
}

/**
 * The three named Saturn transits, each with its own term and its own date.
 *
 * Shown together so the three are not confused with one another, which is what
 * the glossary says each of them is for. Nothing here says what a transit will
 * do to anyone: a chart reports where the pressure falls.
 */
const TRANSITS: readonly {
  label: string;
  term: GlossaryKey;
  of: (
    cycles: Cycles,
  ) => { is_active: boolean; next: string | null; phase?: SadeSatiPhase | null };
}[] = [
  {
    label: copy.futureSadeSati,
    term: 'sadeSati',
    of: (cycles) => ({
      is_active: cycles.sade_sati.is_active,
      next: cycles.sade_sati.next_cycle_start ?? cycles.sade_sati.next_ingress_date ?? null,
      phase: cycles.sade_sati.current_phase ?? null,
    }),
  },
  {
    label: copy.futureAshtamaShani,
    term: 'ashtamaShani',
    of: (cycles) => ({
      is_active: cycles.ashtama_shani.is_active,
      next: cycles.ashtama_shani.next_occurrence ?? cycles.ashtama_shani.next_ingress_date ?? null,
    }),
  },
  {
    label: copy.futureKantakaShani,
    term: 'kantakaShani',
    of: (cycles) => ({
      is_active: cycles.kantaka_shani.is_active,
      next: cycles.kantaka_shani.next_occurrence ?? cycles.kantaka_shani.next_ingress_date ?? null,
    }),
  },
];

export function SaturnCycles({ cycles }: SaturnCyclesProps) {
  return (
    <Card testID="saturn-cycles">
      <Text variant="label" tone="muted" accessibilityRole="header">
        {copy.futureSaturnTitle}
      </Text>
      <Text>{fill(copy.futureSaturnNow, { sign: cycles.saturn.sign })}</Text>
      {TRANSITS.map(({ label, term, of }) => {
        const state = of(cycles);
        return (
          <View key={term} style={styles.transit}>
            <Text>
              <Term name={term}>{label}</Term>
            </Text>
            <Text tone="muted">
              {state.is_active
                ? copy.futureSaturnActive
                : state.next
                  ? fill(copy.futureSaturnNext, { date: describeDob(dayOf(state.next)) })
                  : copy.futureSaturnNoDate}
            </Text>
            {state.is_active && state.phase ? (
              <Text tone="muted">
                {fill(copy.futureSaturnPhase, {
                  phase: SADE_SATI_PHASE_LABEL[state.phase],
                })}
              </Text>
            ) : null}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  transit: { gap: space.xs },
});
