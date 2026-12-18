import { StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, space } from '../theme/tokens';

/** A plain panel: faint lavender-grey, rounded, no border. */
export function Card({ style, ...rest }: ViewProps) {
  const { palette } = useTheme();
  return <View style={[styles.card, { backgroundColor: palette.surface }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    padding: space.lg,
    gap: space.sm,
  },
});
