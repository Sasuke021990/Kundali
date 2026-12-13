import { StyleSheet, View } from 'react-native';

import { copy, fill } from '../copy';
import type { Notable, NotableKind } from '../domain/future';
import { describeDob } from '../domain/time';
import { space } from '../theme/tokens';
import { Card } from './Card';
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
  'dasha-change': copy.todayDasha,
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
      <Text variant="label" tone="muted" accessibilityRole="header">
        {copy.futureNotableTitle}
      </Text>
      {entries.length === 0 ? (
        <Text>{fill(copy.futureNothingNotable, { until: describeDob(through) })}</Text>
      ) : null}
      {entries.map((entry, index) => {
        const shape = NOTABLE_SENTENCE[entry.kind];
        return (
          <View key={`${entry.kind}-${entry.date}-${index}`} style={styles.item}>
            <Text>
              {fill(entry.until ? shape.span : shape.day, {
                date: describeDob(entry.date),
                until: entry.until ? describeDob(entry.until) : '',
                planet: entry.planet ?? '',
                sign: entry.sign ?? '',
              })}
            </Text>
            <Term name={entry.explain}>{NOTABLE_LABEL[entry.kind]}</Term>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  item: { gap: space.xs },
});
