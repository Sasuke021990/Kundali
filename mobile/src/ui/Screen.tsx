import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

/** The widest a screen's content runs: on a tablet, longer lines are hard to read. */
export const SCREEN_MAX_WIDTH = 640;

export interface ScreenProps {
  title?: string;
  children?: React.ReactNode;
  /** Off for a screen that manages its own scrolling, such as a long list. */
  scroll?: boolean;
}

export function Screen({ title, children, scroll = true }: ScreenProps) {
  const { palette } = useTheme();
  const body = (
    <View testID="screen-body" style={styles.body}>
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
        <ScrollView
          testID="screen-scroll"
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          // iOS only: keeps a focused box, and the place matches under it, above
          // the keyboard. Android already resizes the window for it.
          automaticallyAdjustKeyboardInsets
        >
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
  body: {
    flex: 1,
    padding: space.lg,
    gap: space.lg,
    width: '100%',
    maxWidth: SCREEN_MAX_WIDTH,
    alignSelf: 'center',
  },
});
