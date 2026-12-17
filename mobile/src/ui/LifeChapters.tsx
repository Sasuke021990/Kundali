import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy, fill, GRAHA } from '../copy';
import { PERIOD_THEME } from '../copy/future';
import { currentPeriod, dayOf, startedAt, type DashaMahadasha } from '../domain/dasha';
import { describeDob } from '../domain/time';
import { MIN_TAP, space } from '../theme/tokens';
import { Card } from './Card';
import { PlainHeading } from './PlainHeading';
import { Text } from './Text';

export interface LifeChaptersProps {
  mahadashas: readonly DashaMahadasha[];
  /** `YYYY-MM-DD`, so the first chapter is dated from the birth and ages can be counted. */
  birthDate: string;
  /** `YYYY-MM-DD` in the birth place, which decides the chapter running now. */
  today: string;
}

const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

/**
 * The chapter of life running now, kept short: which planet's period it is
 * and until when, the ages it covers and what is left, one line of what
 * tradition links it with, then the sub-period inside it and the chapter
 * that comes next, a line each.
 *
 * What a chapter is waits behind the word Mahadasha, and every chapter with
 * its dates and ages behind All chapters, so the card reads at a glance.
 */
export function LifeChapters({ mahadashas, birthDate, today }: LifeChaptersProps) {
  const [all, setAll] = useState(false);
  const running = currentPeriod(mahadashas, today);
  const sub = running ? currentPeriod(running.antardashas, today) : null;
  const from = running ? mahadashas.indexOf(running) + 1 : mahadashas.findIndex((c) => dayOf(c.start) > today);
  const next = from < 0 ? undefined : mahadashas[from];

  const ages = (chapter: DashaMahadasha) => agesOf(birthDate, startedAt(chapter, birthDate), dayOf(chapter.end));

  return (
    <Card testID="life-chapters">
      <PlainHeading name={copy.futureChaptersName} term="mahadasha" />

      {running ? (
        <View testID="chapter-now" style={styles.block}>
          <Text variant="title">
            {fill(copy.futureChapterNow, { planet: GRAHA[running.lord], end: describeDob(dayOf(running.end)) })}
          </Text>
          <Text>{`${ages(running)} ${left(dayOf(running.end), today)}`}</Text>
          <Text tone="muted">
            {fill(copy.futurePeriodNote, { planet: GRAHA[running.lord], theme: PERIOD_THEME[running.lord] })}
          </Text>
        </View>
      ) : null}

      {sub ? (
        <Text>
          {fill(copy.futureChapterWithin, { planet: GRAHA[sub.lord], end: describeDob(dayOf(sub.end)) })}
        </Text>
      ) : null}
      {next ? (
        <Text>
          {fill(copy.futureChapterNext, {
            planet: GRAHA[next.lord],
            start: describeDob(startedAt(next, birthDate)),
          })}
        </Text>
      ) : null}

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
              <View key={chapter.lord} testID={`chapter-row-${chapter.lord}`} style={styles.row}>
                <Text variant="label" tone={finished ? 'muted' : undefined}>
                  {fill(copy.futurePeriodName, { planet: GRAHA[chapter.lord] })}
                </Text>
                <Text tone={finished ? 'muted' : undefined}>
                  {fill(copy.futureSpan, {
                    start: describeDob(startedAt(chapter, birthDate)),
                    end: describeDob(dayOf(chapter.end)),
                  })}
                </Text>
                <Text tone={finished ? 'muted' : undefined}>{ages(chapter)}</Text>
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

/** "About 7 years to go." Rounded to whole years, which is all a reader needs. */
function left(end: string, today: string): string {
  const years = Math.round(yearsBetween(today, end));
  if (years < 1) return copy.futureYearsLeftUnderOne;
  return fill(copy.futureYearsLeft, {
    left: years === 1 ? copy.futureYearOne : fill(copy.futureYearsMany, { n: years }),
  });
}

/** "Age 25 to 44." or "From birth to age 9." */
function agesOf(birth: string, start: string, end: string): string {
  const from = ageOn(birth, start);
  const to = ageOn(birth, end);
  return from <= 0 ? fill(copy.futureAgeFromBirth, { to }) : fill(copy.futureAgeSpan, { from, to });
}

/** Whole years of age on `date`, counted by birthdays, as people count them. */
function ageOn(birth: string, date: string): number {
  const [by, bm, bd] = birth.split('-').map(Number) as [number, number, number];
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

function yearsBetween(from: string, to: string): number {
  return (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / YEAR_MS;
}

const styles = StyleSheet.create({
  block: { gap: space.xs },
  row: { gap: 2, marginTop: space.xs },
  toggle: { minHeight: MIN_TAP, justifyContent: 'center' },
});
