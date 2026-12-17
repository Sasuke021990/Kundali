import { StyleSheet, View } from 'react-native';

import type { ForecastResult } from '../api/client';
import { copy, fill, GRAHA, SADE_SATI_PHASE_LABEL } from '../copy';
import { currentPeriod, dayOf, type DashaMahadasha } from '../domain/dasha';
import { countAhead, type FutureDay } from '../domain/futureDay';
import { describeDob, describeWeekday } from '../domain/time';
import { space } from '../theme/tokens';
import { Card } from './Card';
import { PlainHeading } from './PlainHeading';
import { Text } from './Text';

export interface FutureSummaryProps {
  mahadashas: readonly DashaMahadasha[] | null;
  /** `YYYY-MM-DD` in the birth place. */
  today: string;
  days: readonly FutureDay[] | null;
  cycles: ForecastResult['saturn_cycles'] | null;
}

/**
 * The tab in five short lines, each a label and one fact: the life period,
 * its sub-period, how the coming days read, the next good one, and Sade Sati.
 *
 * Labelled lines and not a paragraph, at the user's request: a reader looking
 * for one of these finds it by its label. No line names whose chart it is -
 * the profile switcher above already does - so none says "your".
 */
export function FutureSummary({ mahadashas, today, days, cycles }: FutureSummaryProps) {
  const main = mahadashas ? currentPeriod(mahadashas, today) : null;
  const sub = main ? currentPeriod(main.antardashas, today) : null;
  const ahead = days ? countAhead(days, today) : null;
  const last = days?.[days.length - 1]?.date;

  return (
    <Card testID="future-summary">
      <PlainHeading name={copy.futureSummaryName} />
      {main ? (
        <Line
          testID="summary-period"
          label={copy.futureSummaryPeriod}
          value={fill(copy.futureUntil, { planet: GRAHA[main.lord], date: describeDob(dayOf(main.end)) })}
        />
      ) : null}
      {sub ? (
        <Line
          testID="summary-sub"
          label={copy.futureSummarySub}
          value={fill(copy.futureUntil, { planet: GRAHA[sub.lord], date: describeDob(dayOf(sub.end)) })}
        />
      ) : null}
      {ahead && ahead.total > 0 ? (
        <Line
          testID="summary-days"
          label={fill(copy.futureSummaryDays, { n: ahead.total })}
          value={[
            ahead.good === 0
              ? copy.futureGoodDaysNone
              : ahead.good === 1
                ? copy.futureGoodDaysOne
                : fill(copy.futureGoodDaysMany, { n: ahead.good }),
            ahead.avoid > 0 ? fill(copy.futureNotForDeciding, { n: ahead.avoid }) : null,
          ]
            .filter(Boolean)
            .join(', ')}
        />
      ) : null}
      {ahead && ahead.total > 0 && last ? (
        <Line
          testID="summary-good"
          label={copy.futureSummaryNextGood}
          value={
            ahead.firstGood
              ? describeWeekday(ahead.firstGood)
              : fill(copy.futureNoGoodDay, { date: describeDob(last) })
          }
        />
      ) : null}
      {cycles ? (
        <Line testID="summary-sade-sati" label={copy.futureSummarySadeSati} value={sadeSati(cycles)} />
      ) : null}
    </Card>
  );
}

function sadeSati(cycles: ForecastResult['saturn_cycles']): string {
  const sade = cycles.sade_sati;
  if (sade.is_active) {
    return sade.current_phase
      ? fill(copy.futureSadeSatiPhase, { phase: SADE_SATI_PHASE_LABEL[sade.current_phase].toLowerCase() })
      : copy.futureSadeSatiRunning;
  }
  const next = sade.next_cycle_start ?? sade.next_ingress_date ?? null;
  return next ? fill(copy.futureSadeSatiNext, { date: describeDob(dayOf(next)) }) : copy.futureSadeSatiNone;
}

function Line({ label, value, testID }: { label: string; value: string; testID: string }) {
  return (
    <View testID={testID} style={styles.line}>
      <Text variant="label">{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm, alignItems: 'baseline' },
  value: { flexShrink: 1 },
});
