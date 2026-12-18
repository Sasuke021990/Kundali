import { StyleSheet, View } from 'react-native';

import type { ForecastResult } from '../api/client';
import { copy, fill, SADE_SATI_PHASE_LABEL } from '../copy';
import { dayOf } from '../domain/dasha';
import { countAhead, type FutureDay } from '../domain/futureDay';
import { describeMonth, describeShortDay } from '../domain/time';
import { space, type TileTone } from '../theme/tokens';
import { PlainHeading } from './PlainHeading';
import { Text } from './Text';
import { Tile } from './Tile';

export interface FutureSummaryProps {
  /** `YYYY-MM-DD` in the birth place. */
  today: string;
  days: readonly FutureDay[] | null;
  cycles: ForecastResult['saturn_cycles'] | null;
}

/**
 * The forecast at a glance, as three small tiles: how many good days lie
 * ahead, the next one, and Sade Sati. The period running now is the chapters
 * card's to say, so it is not repeated here.
 */
export function FutureSummary({ today, days, cycles }: FutureSummaryProps) {
  const ahead = days ? countAhead(days, today) : null;
  const last = days?.[days.length - 1]?.date;
  const counted = ahead && ahead.total > 0 ? ahead : null;

  return (
    <View testID="future-summary" style={styles.group}>
      <PlainHeading name={copy.futureSummaryName} />
      <View style={styles.row}>
        {counted ? (
          <Glance
            testID="summary-days"
            tone="mint"
            label={copy.futureGlanceGood}
            value={fill(copy.futureGlanceGoodValue, { good: counted.good, total: counted.total })}
            note={counted.avoid > 0 ? fill(copy.futureNotForDeciding, { n: counted.avoid }) : null}
          />
        ) : null}
        {counted && last ? (
          <Glance
            testID="summary-good"
            tone="sky"
            label={copy.futureGlanceNextGood}
            value={
              counted.firstGood
                ? describeShortDay(counted.firstGood)
                : fill(copy.futureGlanceNoGood, { date: describeShortDay(last) })
            }
          />
        ) : null}
        {cycles ? (
          <Glance
            testID="summary-sade-sati"
            tone="butter"
            label={copy.futureGlanceSadeSati}
            value={sadeSati(cycles)}
          />
        ) : null}
      </View>
    </View>
  );
}

function sadeSati(cycles: ForecastResult['saturn_cycles']): string {
  const sade = cycles.sade_sati;
  if (sade.is_active) {
    return sade.current_phase
      ? fill(copy.futureGlanceSadePhase, {
          phase: SADE_SATI_PHASE_LABEL[sade.current_phase].toLowerCase(),
        })
      : copy.futureGlanceSadeNow;
  }
  const next = sade.next_cycle_start ?? sade.next_ingress_date ?? null;
  return next
    ? fill(copy.futureGlanceSadeFrom, { month: describeMonth(dayOf(next)) })
    : copy.futureGlanceSadeNone;
}

function Glance({
  label,
  value,
  note = null,
  tone,
  testID,
}: {
  label: string;
  value: string;
  note?: string | null;
  tone: TileTone;
  testID: string;
}) {
  return (
    <Tile tone={tone} testID={testID} style={styles.tile}>
      <Text variant="label" tone="muted">
        {label}
      </Text>
      <Text variant="title">{value}</Text>
      {note ? <Text tone="muted">{note}</Text> : null}
    </Tile>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.md },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: { flexGrow: 1, flexBasis: '30%', padding: space.md, gap: space.xs },
});
