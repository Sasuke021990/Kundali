import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy, fill, GRAHA } from '../copy';
import { PERIOD_THEME } from '../copy/future';
import { currentPeriod, dayOf, startedAt, type DashaMahadasha, type DashaPeriod } from '../domain/dasha';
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

/** How many chapters after the current one to name before "All chapters". */
const AHEAD = 2;

const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

/**
 * The chapter of life running now, the sub-period inside it, and the two
 * chapters after it, in plain terms: dates, the ages they cover, how long
 * they last, and one line of what tradition links each with.
 *
 * A short line first says what a chapter is, since a reader new to astrology
 * has no reason to know. The full cycle runs past a hundred years; it is
 * still one tap away.
 */
export function LifeChapters({ mahadashas, birthDate, today }: LifeChaptersProps) {
  const [all, setAll] = useState(false);
  const running = currentPeriod(mahadashas, today);
  const sub = running ? currentPeriod(running.antardashas, today) : null;
  const after = running && sub ? running.antardashas[running.antardashas.indexOf(sub) + 1] : undefined;
  const from = running ? mahadashas.indexOf(running) + 1 : mahadashas.findIndex((c) => dayOf(c.start) > today);
  const next = from < 0 ? [] : mahadashas.slice(from, from + AHEAD);

  const span = (chapter: DashaMahadasha) =>
    fill(copy.futureSpan, {
      start: describeDob(startedAt(chapter, birthDate)),
      end: describeDob(dayOf(chapter.end)),
    });
  const ages = (chapter: DashaMahadasha) => agesOf(birthDate, startedAt(chapter, birthDate), dayOf(chapter.end));
  const length = (chapter: DashaMahadasha) => Math.round(yearsBetween(dayOf(chapter.start), dayOf(chapter.end)));

  return (
    <Card testID="life-chapters">
      <PlainHeading name={copy.futureChaptersName} />
      <Text>{copy.futureChaptersIntro}</Text>

      {running ? (
        <View testID="chapter-now" style={styles.block}>
          <Text variant="label" tone="muted">
            {copy.futureNowLabel}
          </Text>
          <Text variant="title">{fill(copy.futurePeriodName, { planet: GRAHA[running.lord] })}</Text>
          <Text>{span(running)}</Text>
          <Text>{`${ages(running)} ${progress(length(running), dayOf(running.end), today)}`}</Text>
          <Text>{fill(copy.futurePeriodNote, { planet: GRAHA[running.lord], theme: PERIOD_THEME[running.lord] })}</Text>
        </View>
      ) : null}

      {sub ? (
        <View testID="chapter-within" style={styles.block}>
          <Text variant="label" tone="muted">
            {copy.futureWithinLabel}
          </Text>
          <Text variant="label">{subLine(copy.futureSubNow, sub)}</Text>
          <Text>{fill(copy.futureSubNote, { planet: GRAHA[sub.lord], theme: PERIOD_THEME[sub.lord] })}</Text>
          {after ? <Text tone="muted">{subLine(copy.futureSubAfter, after)}</Text> : null}
        </View>
      ) : null}

      {next.length > 0 ? (
        <View testID="chapter-next" style={styles.block}>
          <Text variant="label" tone="muted">
            {copy.futureComingLabel}
          </Text>
          {next.map((chapter) => (
            <View key={chapter.lord} style={styles.next}>
              <Text variant="label">{fill(copy.futurePeriodName, { planet: GRAHA[chapter.lord] })}</Text>
              <Text>{span(chapter)}</Text>
              <Text>{`${ages(chapter)} ${fill(copy.futureYearsInAll, { total: years(length(chapter)) })}`}</Text>
              <Text tone="muted">
                {fill(copy.futurePeriodNote, { planet: GRAHA[chapter.lord], theme: PERIOD_THEME[chapter.lord] })}
              </Text>
            </View>
          ))}
        </View>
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
                <Text tone={finished ? 'muted' : undefined}>{span(chapter)}</Text>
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

function subLine(template: string, period: DashaPeriod): string {
  return fill(template, { planet: GRAHA[period.lord], end: describeDob(dayOf(period.end)) });
}

function years(n: number): string {
  return n === 1 ? copy.futureYearOne : fill(copy.futureYearsMany, { n });
}

/** "19 years in all: about 12 done, 7 to go." Rounded to whole years, which is all a reader needs. */
function progress(total: number, end: string, today: string): string {
  const left = Math.round(yearsBetween(today, end));
  if (left < 1) return fill(copy.futureYearsEnding, { total: years(total) });
  const done = total - left;
  if (done < 1) return fill(copy.futureYearsBegun, { total: years(total) });
  return fill(copy.futureYearsProgress, { total: years(total), done, left });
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
  block: { gap: space.xs, marginTop: space.sm },
  next: { gap: 2, marginTop: space.xs },
  row: { gap: 2 },
  toggle: { minHeight: MIN_TAP, justifyContent: 'center' },
});
