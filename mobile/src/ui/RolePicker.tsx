import { Pressable, StyleSheet, View } from 'react-native';

import type { Profile } from '../store/store';
import { MIN_TAP, radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface RolePickerProps {
  label: string;
  profiles: readonly Profile[];
  chosen: Profile | null;
  onChoose: (profile: Profile) => void;
  testID: string;
}

/**
 * One role-labelled list of the saved births.
 *
 * `ProfileSwitcher`'s shape, with two differences that matter: the label comes
 * from the caller rather than being fixed, and the choice is reported upward
 * instead of changing which profile this session shows. The Match screen holds
 * two choices at once and neither of them is the session's own.
 *
 * Every name stays on screen rather than hiding behind a "change" tap: a
 * reader setting two roles is comparing the lists, not switching between them.
 */
export function RolePicker({ label, profiles, chosen, onChoose, testID }: RolePickerProps) {
  const { palette } = useTheme();
  return (
    <View testID={testID} style={styles.group}>
      <Text variant="label" tone="muted">
        {label}
      </Text>
      {profiles.map((profile) => {
        const picked = profile.id === chosen?.id;
        return (
          <Pressable
            key={profile.id}
            accessibilityRole="button"
            accessibilityLabel={profile.name}
            accessibilityState={{ selected: picked }}
            onPress={() => onChoose(profile)}
            style={[styles.tap, { backgroundColor: picked ? palette.accentFill : palette.surface }]}
          >
            <Text style={{ color: picked ? palette.onAccent : palette.text }}>{profile.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flex: 1, gap: space.xs },
  tap: {
    minHeight: MIN_TAP,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
});
