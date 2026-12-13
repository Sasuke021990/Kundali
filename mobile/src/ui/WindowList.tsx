import { StyleSheet, View } from 'react-native';

import type { components } from '../api/generated/contract';
import { copy, fill } from '../copy';
import { describeTime } from '../domain/time';
import { wallClock, windowStatus } from '../domain/today';
import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import type { GlossaryKey } from '../copy/glossary';
import { Card } from './Card';
import { Term } from './Term';
import { Text } from './Text';

type InauspiciousWindows = components['schemas']['InauspiciousWindows'];

export interface WindowListProps {
  windows: InauspiciousWindows;
  now: Date;
}

/** The three daytime windows, in the order they fall on a weekday. */
const ORDER: [keyof InauspiciousWindows, string, GlossaryKey][] = [
  ['rahu_kaalam', copy.todayRahu, 'rahuKaalam'],
  ['yamaganda', copy.todayYamaganda, 'yamaganda'],
  ['gulika_kaalam', copy.todayGulika, 'gulikaKaalam'],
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

export function WindowList({ windows, now }: WindowListProps) {
  const { palette } = useTheme();
  return (
    <Card testID="windows">
      <Text variant="title" accessibilityRole="header">
        {copy.todayWindows}
      </Text>
      {ORDER.map(([key, name, term]) => {
        const window = windows[key];
        const status = windowStatus(window, now);
        return (
          <View
            key={key}
            testID={`window-${key}`}
            style={[styles.row, { borderBottomColor: palette.border }]}
          >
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
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  name: { gap: 2 },
});
