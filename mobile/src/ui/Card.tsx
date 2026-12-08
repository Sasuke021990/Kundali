import { StyleSheet, View, type ViewProps } from 'react-native';

import { radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

/** A panel on the page background. */
export function Card({ style, ...rest }: ViewProps) {
  const { palette } = useTheme();
  return (
    <View
      style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }, style]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
  },
});
