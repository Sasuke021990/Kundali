import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import { useSelectedProfile } from '../services';
import { MIN_TAP, space } from '../theme/tokens';
import { Text } from './Text';

/**
 * The name at the top of every personal screen. Changing it here changes what
 * this session shows, never which profile is the default.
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
        <Text variant="title">{selected.name}</Text>
        {profiles.length > 1 ? (
          <Pressable
            accessibilityRole="button"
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
});
