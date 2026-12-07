import { StyleSheet, View } from 'react-native';

import { radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface NoticeProps {
  message: string;
  kind?: 'info' | 'warning';
}

/** A short message set off from the page: an explanation or a caution. */
export function Notice({ message, kind = 'info' }: NoticeProps) {
  const { palette } = useTheme();
  const edge = kind === 'warning' ? palette.danger : palette.accent;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.notice, { borderLeftColor: edge, backgroundColor: palette.surface }]}
    >
      <Text tone={kind === 'warning' ? 'danger' : 'muted'}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    borderLeftWidth: 4,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
  },
});
