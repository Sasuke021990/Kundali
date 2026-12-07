import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface ScreenProps {
  title?: string;
  children?: React.ReactNode;
  /** Off for a screen that manages its own scrolling, such as a long list. */
  scroll?: boolean;
}

export function Screen({ title, children, scroll = true }: ScreenProps) {
  const { palette } = useTheme();
  const body = (
    <View style={styles.body}>
      {title ? (
        <Text variant="heading" accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: palette.background }]} edges={['top']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {body}
        </ScrollView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1 },
  body: { flex: 1, padding: space.lg, gap: space.lg },
});
