import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy, fill } from '../copy';
import { describeWeekday, nowInZone } from '../domain/time';
import { useSelectedProfile } from '../services';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TAP, radius, space } from '../theme/tokens';
import { Text } from './Text';

export interface GreetingProps {
  now: Date;
  /** The place the day is read for; the hour and the date are its own. */
  timezone: string;
}

/** Before noon is morning, before five is afternoon, and the rest is evening. */
function greetingFor(hour: number): string {
  if (hour < 12) return copy.greetingMorning;
  if (hour < 17) return copy.greetingAfternoon;
  return copy.greetingEvening;
}

/**
 * The top of Today: a greeting by the hour, by the reader's own name, and
 * the date. The round initial on the right chooses whose chart is shown; when
 * that is someone else's, a line says so, and the greeting stays the
 * reader's.
 */
export function Greeting({ now, timezone }: GreetingProps) {
  const { palette } = useTheme();
  const { profiles, selected, ownId, select } = useSelectedProfile();
  const [open, setOpen] = useState(false);
  const { date, time } = nowInZone(timezone, now);
  const greeting = greetingFor(Number(time.slice(0, 2)));
  const owner = profiles.find((profile) => profile.id === ownId) ?? null;
  const other = selected && selected.id !== ownId ? selected : null;

  return (
    <View style={styles.group}>
      <View style={styles.row}>
        <View style={styles.words}>
          <Text variant="heading" accessibilityRole="header">
            {owner ? fill(copy.greetingNamed, { greeting, name: owner.name }) : greeting}
          </Text>
          <Text tone="muted">{describeWeekday(date)}</Text>
          {other ? (
            <Text tone="accent">{fill(copy.greetingShowing, { name: other.name })}</Text>
          ) : null}
        </View>
        {selected ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.greetingChoose}
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen((shown) => !shown)}
            style={[styles.initial, { backgroundColor: palette.accentFill }]}
          >
            <Text variant="title" tone="onAccent" maxFontSizeMultiplier={1.3}>
              {selected.name.slice(0, 1).toUpperCase()}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {open ? (
        <View style={[styles.menu, { backgroundColor: palette.surface }]}>
          {profiles.map((profile) => (
            <Pressable
              key={profile.id}
              accessibilityRole="button"
              accessibilityState={{ selected: profile.id === selected?.id }}
              onPress={() => {
                select(profile.id);
                setOpen(false);
              }}
              style={styles.tap}
            >
              <Text tone={profile.id === selected?.id ? 'accent' : 'body'}>{profile.name}</Text>
            </Pressable>
          ))}
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setOpen(false);
              router.push('/profiles');
            }}
            style={styles.tap}
          >
            <Text tone="accent" style={styles.manage}>
              {copy.greetingManage}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  words: { flex: 1, gap: 2 },
  initial: {
    width: 48,
    height: 48,
    minWidth: MIN_TAP,
    minHeight: MIN_TAP,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menu: { borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: space.xs },
  tap: { minHeight: MIN_TAP, justifyContent: 'center' },
  manage: { fontWeight: '600' },
});
