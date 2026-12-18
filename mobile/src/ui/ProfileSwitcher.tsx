import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import { useSelectedProfile } from '../services';
import { MIN_TAP, space } from '../theme/tokens';
import { Text } from './Text';

/**
 * The name at the top of every personal screen. Changing it here changes what
 * this session shows, never which profile is the default.
 *
 * Two things a reader does with their profiles, and they are not the same
 * size: switching person happens all the time, and is this control; adding,
 * editing, deleting or marking one as their own happens rarely, and was
 * spending a slot in the tab bar on it. The name leads there instead.
 */
export function ProfileSwitcher() {
  const { profiles, selected, select } = useSelectedProfile();
  const [open, setOpen] = useState(false);
  if (!selected) return null;
  return (
    <View style={styles.group}>
      <Text variant="label" tone="muted">
        {copy.profileShowing}
      </Text>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint={copy.profileManageHint}
          onPress={() => router.push('/profiles')}
          style={styles.tap}
        >
          {/*
            Underlined, as every other tappable word in the app is: with the
            Profiles tab gone this is the only way to add, edit or delete one,
            and with a single profile saved the "Change" link beside it is not
            rendered either - so a title with no cue would leave the row
            holding nothing a sighted reader could see to press.
          */}
          <Text variant="title" style={styles.name}>
            {selected.name}
          </Text>
        </Pressable>
        {profiles.length > 1 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={() => setOpen((shown) => !shown)}
            style={styles.tap}
          >
            <Text tone="accent">{copy.profileChange}</Text>
          </Pressable>
        ) : null}
      </View>
      {open
        ? profiles.map((profile) => (
            <Pressable
              key={profile.id}
              accessibilityRole="button"
              accessibilityState={{ selected: profile.id === selected.id }}
              onPress={() => {
                select(profile.id);
                setOpen(false);
              }}
              style={styles.tap}
            >
              <Text tone={profile.id === selected.id ? 'accent' : 'body'}>{profile.name}</Text>
            </Pressable>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  tap: { minHeight: MIN_TAP, justifyContent: 'center' },
  name: { textDecorationLine: 'underline' },
});
