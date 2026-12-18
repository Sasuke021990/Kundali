import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy, fill, GRAHA } from '../copy';
import { PERIOD_THEME } from '../copy/future';
import { currentPeriod, dayOf, startedAt, type DashaMahadasha, type DashaPeriod } from '../domain/dasha';
import { describeDob } from '../domain/time';
import { MIN_TAP, radius, space } from '../theme/tokens';
import { planetPicture } from './DashaCard';
import { Illustration } from './Illustration';
import { PlainHeading } from './PlainHeading';
import { Text } from './Text';
import { Tile } from './Tile';

export interface LifeChaptersProps {
  mahadashas: readonly DashaMahadasha[];
  /** `YYYY-MM-DD`, so the first chapter is dated from the birth. */
  birthDate: string;
  /** `YYYY-MM-DD` in the birth place, which decides the chapter running now. */
  today: string;
}

/**
 * The chapter of life running now, kept short: one statement of the period
 * and the sub-period inside it with their end dates, one of what tradition
 * links each with, then the chapter that comes next.
 *
 * Every chapter opens with its own planet's sub-period; then the planet is
 * named once, not twice.
 *
 * What a chapter is waits behind the word Mahadasha, and every chapter with
 * its dates behind All chapters, so the card reads at a glance.
 */
export function LifeChapters({ mahadashas, birthDate, today }: LifeChaptersProps) {
  const [all, setAll] = useState(false);
  const running = currentPeriod(mahadashas, today);
  const sub = running ? currentPeriod(running.antardashas, today) : null;
  const from = running ? mahadashas.indexOf(running) + 1 : mahadashas.findIndex((c) => dayOf(c.start) > today);
  const next = from < 0 ? undefined : mahadashas[from];

  return (
    <Tile tone="lavender" large testID="life-chapters">
      <View style={styles.scene}>
        <Illustration name="future" aspect={1344 / 928} style={styles.sky} />
        {running ? (
          <Illustration name={planetPicture(running.lord)} size={84} style={styles.planet} />
        ) : null}
      </View>
      <View testID="life-chapters-top" style={styles.top}>
        <View style={styles.name}>
          <PlainHeading name={copy.futureChaptersName} term="mahadasha" />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: all }}
          onPress={() => setAll(!all)}
          style={styles.toggle}
        >
          <Text tone="accent" style={styles.link}>
            {all ? copy.futureFewerChapters : copy.futureAllChapters}
          </Text>
        </Pressable>
      </View>

      {running ? (
        <View testID="chapter-now" style={styles.block}>
          <Text variant="label">{nowLine(running, sub)}</Text>
          <Text>{noteLine(running, sub)}</Text>
        </View>
      ) : null}

      {next ? (
        <Text>
          {fill(copy.futureChapterNext, {
            planet: GRAHA[next.lord],
            start: describeDob(startedAt(next, birthDate)),
          })}
        </Text>
      ) : null}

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
    </Tile>
  );
}

/** The period and the sub-period inside it, with their end dates, as one statement. */
function nowLine(running: DashaMahadasha, sub: DashaPeriod | null): string {
  const base = { planet: GRAHA[running.lord], end: describeDob(dayOf(running.end)) };
  if (!sub) return fill(copy.futureChapterNow, base);
  const subEnd = describeDob(dayOf(sub.end));
  return sub.lord === running.lord
    ? fill(copy.futureChapterNowOwnSub, { ...base, subEnd })
    : fill(copy.futureChapterNowWithSub, { ...base, sub: GRAHA[sub.lord], subEnd });
}

/** What tradition links the period with, and the sub-period when it is another planet's. */
function noteLine(running: DashaMahadasha, sub: DashaPeriod | null): string {
  const theme = PERIOD_THEME[running.lord];
  return sub && sub.lord !== running.lord
    ? fill(copy.futurePeriodNoteWithSub, { theme, subTheme: PERIOD_THEME[sub.lord] })
    : fill(copy.futurePeriodNote, { theme });
}

const styles = StyleSheet.create({
  scene: { marginBottom: space.xs },
  sky: { borderRadius: radius.md },
  planet: { position: 'absolute', right: space.sm, bottom: -space.sm },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  name: { flex: 1 },
  link: { fontWeight: '600' },
  block: { gap: space.xs },
  row: { gap: 2, marginTop: space.xs },
  toggle: { minHeight: MIN_TAP, justifyContent: 'center' },
});
