import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy, fill } from '../copy';
import { currentPeriod, dayOf, startedAt, type DashaMahadasha } from '../domain/dasha';
import { describeDob } from '../domain/time';
import { MIN_TAP, space } from '../theme/tokens';
import { Card } from './Card';
import { Term } from './Term';
import { Text } from './Text';

export interface DashaTimelineProps {
  /** The chapters of this life, earliest first. */
  mahadashas: readonly DashaMahadasha[];
  /** `YYYY-MM-DD`, so the chapter that opened before it can be dated honestly. */
  birthDate: string;
  /** `YYYY-MM-DD` in the birth place, which decides the chapter running now. */
  today: string;
}

/**
 * The whole Vimshottari cycle, the chapter running now marked.
 *
 * One chapter opens at a time. Its sub-periods arrive nested in the same
 * response, so opening one costs nothing but the tap - and nine mahadashas
 * alone, each six to twenty years long, are too coarse to plan around.
 */
export function DashaTimeline({ mahadashas, birthDate, today }: DashaTimelineProps) {
  const [open, setOpen] = useState<string | null>(null);
  const running = currentPeriod(mahadashas, today);

  return (
    <Card testID="dasha-timeline">
      <Text variant="label" tone="muted">
        <Term name="mahadasha">{copy.futureTimelineTitle}</Term>
      </Text>
      {mahadashas.map((chapter) => {
        const isOpen = open === chapter.lord;
        // The sub-period running now, so a reader who opens the chapter they
        // are in does not have to compare nine date ranges by eye.
        const runningSub = running?.lord === chapter.lord
          ? currentPeriod(chapter.antardashas, today)
          : null;
        return (
          <View key={chapter.lord} testID={`mahadasha-${chapter.lord}`} style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              accessibilityHint={isOpen ? copy.futureCollapseHint : copy.futureExpandHint}
              onPress={() => setOpen(isOpen ? null : chapter.lord)}
              style={styles.target}
            >
              <Text>
                {fill(copy.futureChapter, {
                  lord: chapter.lord,
                  start: describeDob(startedAt(chapter, birthDate)),
                  end: describeDob(dayOf(chapter.end)),
                })}
              </Text>
              {running?.lord === chapter.lord ? (
                <Text tone="accent">{copy.futureRunningNow}</Text>
              ) : null}
            </Pressable>
            {isOpen
              ? chapter.antardashas.map((sub) => (
                  <View
                    key={`${chapter.lord}-${sub.lord}`}
                    testID={`antardasha-${chapter.lord}-${sub.lord}`}
                    style={styles.sub}
                  >
                    <Text tone="muted">
                      {fill(copy.futureSubPeriod, {
                        lord: sub.lord,
                        start: describeDob(startedAt(sub, birthDate)),
                        end: describeDob(dayOf(sub.end)),
                      })}
                    </Text>
                    {runningSub?.lord === sub.lord ? (
                      <Text tone="accent">{copy.futureRunningNow}</Text>
                    ) : null}
                  </View>
                ))
              : null}
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.xs },
  target: { minHeight: MIN_TAP, justifyContent: 'center' },
  sub: { paddingLeft: space.lg },
});
