import { Pressable, StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import type { Sex } from '../store/store';
import { MIN_TAP, radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

const CHOICES: readonly [Sex, string][] = [
  ['male', copy.profileSexMale],
  ['female', copy.profileSexFemale],
];

/** Male and Female as two pills; the chosen one is indigo. */
export function SexPills({ value, onChoose }: { value: Sex | null; onChoose(sex: Sex): void }) {
  const { palette } = useTheme();
  return (
    <View style={styles.row}>
      {CHOICES.map(([sex, word]) => {
        const picked = value === sex;
        return (
          <Pressable
            key={sex}
            accessibilityRole="button"
            accessibilityLabel={word}
            accessibilityState={{ selected: picked }}
            onPress={() => onChoose(sex)}
            style={[styles.pill, { backgroundColor: picked ? palette.accentFill : palette.surface }]}
          >
            <Text style={{ color: picked ? palette.onAccent : palette.text }}>{word}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  pill: {
    minHeight: MIN_TAP,
    minWidth: 96,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
});
