import { Pressable, type PressableProps, StyleSheet, View } from 'react-native';

import { MIN_TAP, radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  title: string;
  variant?: 'primary' | 'secondary' | 'quiet';
}

/** At least 44 by 44 points, as the design requires for every tap target. */
export function Button({ title, variant = 'primary', disabled, ...rest }: ButtonProps) {
  const { palette } = useTheme();
  const filled = variant === 'primary';
  const outlined = variant === 'secondary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      style={({ pressed }) => [styles.press, { opacity: disabled ? 0.45 : pressed ? 0.7 : 1 }]}
      {...rest}
    >
      <View
        style={[
          styles.body,
          filled && { backgroundColor: palette.accentFill },
          outlined && { borderWidth: 1.5, borderColor: palette.accent },
        ]}
      >
        <Text variant="body" tone={filled ? 'onAccent' : 'accent'} style={styles.label}>
          {title}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  press: { minHeight: MIN_TAP, minWidth: MIN_TAP, justifyContent: 'center' },
  body: {
    minHeight: MIN_TAP,
    minWidth: MIN_TAP,
    paddingVertical: space.md,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontWeight: '600', textAlign: 'center' },
});
