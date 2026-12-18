import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { components } from '../api/generated/contract';
import { copy, fill } from '../copy';
import { describeTime } from '../domain/time';
import { wallClock, windowStatus } from '../domain/today';
import { radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import type { GlossaryKey } from '../copy/glossary';
import { Card } from './Card';
import { PlainHeading } from './PlainHeading';
import { Term } from './Term';
import { Text } from './Text';
import { Tile } from './Tile';

type InauspiciousWindows = components['schemas']['InauspiciousWindows'];

export interface WindowListProps {
  windows: InauspiciousWindows;
  now: Date;
}

/** The three daytime windows: each one's name, its word to look up, its reading. */
const ORDER: [keyof InauspiciousWindows, string, GlossaryKey, string][] = [
  ['rahu_kaalam', copy.todayRahu, 'rahuKaalam', copy.todayRahuMeans],
  ['yamaganda', copy.todayYamaganda, 'yamaganda', copy.todayYamagandaMeans],
  ['gulika_kaalam', copy.todayGulika, 'gulikaKaalam', copy.todayGulikaMeans],
];

/** The window `now` falls inside, if any. At most one is ever running. */
export function activeWindow(
  windows: InauspiciousWindows,
  now: Date,
): { name: string; end: string } | null {
  for (const [key, name] of ORDER) {
    if (windowStatus(windows[key], now) === 'active') return { name, end: windows[key].end };
  }
  return null;
}

/**
 * The windows, each saying what it is for as long as that is any use.
 *
 * One that has ended folds back to its name and its times: by evening the card
 * would otherwise spend half its height explaining hours that are over.
 */
export function WindowList({ windows, now }: WindowListProps) {
  return (
    <Card testID="windows">
      <PlainHeading name={copy.todayWindows} />
      {ORDER.map(([key, name, term, means]) => {
        const window = windows[key];
        const status = windowStatus(window, now);
        return (
          <Row key={key} running={status === 'active'} testID={`window-${key}`}>
            <View style={styles.line}>
              <View style={styles.name}>
                <Term name={term}>{name}</Term>
                <Text tone="muted">
                  {fill(copy.todayWindowTimes, {
                    start: describeTime(wallClock(window.start).time),
                    end: describeTime(wallClock(window.end).time),
                  })}
                </Text>
              </View>
              {status === 'active' ? <Text tone="danger">{copy.todayNow}</Text> : null}
              {status === 'elapsed' ? <Text tone="muted">{copy.todayEnded}</Text> : null}
            </View>
            {status === 'elapsed' ? null : <Text tone="muted">{means}</Text>}
          </Row>
        );
      })}
    </Card>
  );
}

/** One window, on a white row; the one running now is tinted peach. */
function Row({ running, testID, children }: { running: boolean; testID: string; children: ReactNode }) {
  const { palette } = useTheme();
  if (running) {
    return (
      <Tile tone="peach" testID={testID} style={styles.row}>
        {children}
      </Tile>
    );
  }
  return (
    <View testID={testID} style={[styles.row, { backgroundColor: palette.background }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: space.xs,
    padding: space.md,
    borderRadius: radius.sm,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
  },
  // So the times wrap at the largest text size and leave the status its room.
  name: { gap: 2, flexShrink: 1 },
});
