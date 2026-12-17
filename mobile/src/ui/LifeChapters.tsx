import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy, fill, GRAHA } from '../copy';
import { PERIOD_NOTE } from '../copy/future';
import { currentPeriod, dayOf, startedAt, type DashaMahadasha } from '../domain/dasha';
import { describeDob } from '../domain/time';
import { MIN_TAP, space } from '../theme/tokens';
import { Card } from './Card';
import { PlainHeading } from './PlainHeading';
import { Text } from './Text';

export interface LifeChaptersProps {
  mahadashas: readonly DashaMahadasha[];
  /** `YYYY-MM-DD`, so the first chapter is dated from the birth. */
  birthDate: string;
  /** `YYYY-MM-DD` in the birth place, which decides the chapter running now. */
  today: string;
}

/** How many chapters after the current one to name before "All chapters". */
const AHEAD = 2;

/**
 * The period of life running now, its sub-period, and the two after it, each
 * with one line of what tradition links that planet's period with.
 *
 * The full cycle runs past a hundred years. Nine rows of planet names and
 * dates, most of them finished or decades off, told a reader nothing; the
 * whole list is still one tap away.
 */
export function LifeChapters({ mahadashas, birthDate, today }: LifeChaptersProps) {
  const [all, setAll] = useState(false);
  const running = currentPeriod(mahadashas, today);
  const sub = running ? currentPeriod(running.antardashas, today) : null;
  const from = running ? mahadashas.indexOf(running) + 1 : mahadashas.findIndex((c) => dayOf(c.start) > today);
  const next = from < 0 ? [] : mahadashas.slice(from, from + AHEAD);
  const dates = (chapter: DashaMahadasha) => ({
    start: describeDob(startedAt(chapter, birthDate)),
    end: describeDob(dayOf(chapter.end)),
  });

  return (
    <Card testID="life-chapters">
      <PlainHeading name={copy.futureChaptersName} />
      {running ? (
        <View style={styles.block}>
          <Text variant="title">
            {fill(copy.futureChapterNow, { planet: GRAHA[running.lord], end: dates(running).end })}
          </Text>
          <Text>{PERIOD_NOTE[running.lord]}</Text>
          {sub ? (
            <Text tone="muted">
              {fill(copy.futureChapterWithin, { planet: GRAHA[sub.lord], end: describeDob(dayOf(sub.end)) })}
            </Text>
          ) : null}
        </View>
      ) : null}
      {next.map((chapter, index) => (
        <View key={chapter.lord} style={styles.block}>
          <Text variant="label">
            {fill(index === 0 ? copy.futureChapterNext : copy.futureChapterThen, {
              planet: GRAHA[chapter.lord],
              ...dates(chapter),
            })}
          </Text>
          <Text tone="muted">{PERIOD_NOTE[chapter.lord]}</Text>
        </View>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: all }}
        onPress={() => setAll(!all)}
        style={styles.toggle}
      >
        <Text tone="accent">{all ? copy.futureFewerChapters : copy.futureAllChapters}</Text>
      </Pressable>
      {all ? (
        <View testID="all-chapters" style={styles.block}>
          {mahadashas.map((chapter) => {
            const finished = dayOf(chapter.end) <= today;
            return (
              <View key={chapter.lord} testID={`chapter-${chapter.lord}`} style={styles.row}>
                <Text tone={finished ? 'muted' : undefined}>
                  {fill(copy.futureChapter, { lord: GRAHA[chapter.lord], ...dates(chapter) })}
                </Text>
                {chapter === running ? (
                  <Text tone="accent">{copy.futureRunningNow}</Text>
                ) : finished ? (
                  <Text tone="muted">{copy.futureChapterFinished}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.xs },
  row: { gap: 2 },
  toggle: { minHeight: MIN_TAP, justifyContent: 'center' },
});
