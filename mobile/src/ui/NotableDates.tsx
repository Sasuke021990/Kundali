import { StyleSheet, View } from 'react-native';

import { copy, fill, GRAHA, rashiName } from '../copy';
import type { Notable, NotableKind } from '../domain/future';
import { describeDob } from '../domain/time';
import { space } from '../theme/tokens';
import { Card } from './Card';
import { PlainHeading } from './PlainHeading';
import { Term } from './Term';
import { Text } from './Text';

export interface NotableDatesProps {
  /** What the server marked in the span, soonest first. */
  entries: readonly Notable[];
  /** The last day the forecast covers, `YYYY-MM-DD`. */
  through: string;
}

/**
 * Two sentences per kind: one for a single day, one for a stretch.
 *
 * Both are whole. Turning "On {date}" into "From {date} to {until}" by
 * appending a clause would not survive Hindi or Kannada word order, which is
 * why section 11 forbids it.
 */
export const NOTABLE_SENTENCE: Record<NotableKind, { day: string; span: string }> = {
  chandrashtama: {
    day: copy.futureNotableChandrashtamaDay,
    span: copy.futureNotableChandrashtamaSpan,
  },
  combustion: { day: copy.futureNotableCombustionDay, span: copy.futureNotableCombustionSpan },
  friction: { day: copy.futureNotableFrictionDay, span: copy.futureNotableFrictionSpan },
  peak: { day: copy.futureNotablePeakDay, span: copy.futureNotablePeakSpan },
  'dasha-change': {
    day: copy.futureNotableDashaChangeDay,
    span: copy.futureNotableDashaChangeSpan,
  },
  'sign-change': { day: copy.futureNotableSignChangeDay, span: copy.futureNotableSignChangeSpan },
};

/**
 * The term's own word, so a reader can look it up elsewhere.
 *
 * Never a phrase the sentence above it already carries - the label is a second
 * affordance, not a repetition - and never another condition's name: a two-day
 * Moon transit is Chandrashtama, where Sade Sati is Saturn's seven and a half
 * years, and the glossary keeps the two apart on purpose.
 */
export const NOTABLE_LABEL: Record<NotableKind, string> = {
  chandrashtama: copy.futureTermChandrashtama,
  combustion: copy.chartCombust,
  friction: copy.futureTermTaraBala,
  peak: copy.futureTermTaraBala,
  'dasha-change': copy.futureTermPeriod,
  'sign-change': copy.futureTermSignChange,
};

/**
 * The dates worth knowing in the span the forecast covers.
 *
 * Only what the server marked. A quiet three months says so rather than
 * rendering an empty list, and no time of day appears anywhere: the daytime
 * windows belong to Today, by D26.
 */
export function NotableDates({ entries, through }: NotableDatesProps) {
  return (
    <Card testID="notable-dates">
      <PlainHeading line={summary(entries.length, through)} />
      <Text variant="label" tone="muted">
        {copy.futureNotableTitle}
      </Text>
      {entries.map((entry, index) => {
        const shape = NOTABLE_SENTENCE[entry.kind];
        return (
          <View key={`${entry.kind}-${entry.date}-${index}`} style={styles.item}>
            <Text>
              {fill(entry.until ? shape.span : shape.day, {
                date: describeDob(entry.date),
                until: entry.until ? describeDob(entry.until) : '',
                planet: entry.planet ? GRAHA[entry.planet] : '',
                sign: entry.sign ? rashiName(entry.sign) : '',
              })}
            </Text>
            <Term name={entry.explain}>{NOTABLE_LABEL[entry.kind]}</Term>
          </View>
        );
      })}
    </Card>
  );
}

/**
 * How the stretch looks, before the dates themselves.
 *
 * A reader who only wants to know whether the next three months hold anything
 * reads this line and stops. Each date keeps its own sentence and the name of
 * the technique that marked it, so none of the working moves behind a tap:
 * a panel here would say what the rows already say.
 */
function summary(count: number, through: string): string {
  const until = describeDob(through);
  if (count === 0) return fill(copy.futureNothingNotable, { until });
  if (count === 1) return fill(copy.futureNotableSummaryOne, { until });
  return fill(copy.futureNotableSummary, { n: count, until });
}

const styles = StyleSheet.create({
  item: { gap: space.xs },
});
