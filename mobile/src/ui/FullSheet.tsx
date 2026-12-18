import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { copy } from '../copy';
import { MIN_TAP, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';
import { useReducedMotion } from './useReducedMotion';

export interface FullSheetProps {
  visible: boolean;
  onClose(): void;
  /** What Back returns to, for a screen reader: "Back to the calendar". */
  backLabel: string;
  testID: string;
  children: ReactNode;
}

/**
 * Something tapped, opened over the whole screen. Back at the top closes it,
 * as does the phone's own back button (`onRequestClose`), and what is inside
 * scrolls under a Back bar that stays put.
 */
export function FullSheet({ visible, onClose, backLabel, testID, children }: FullSheetProps) {
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  return (
    <Modal
      visible={visible}
      animationType={reduced ? 'none' : 'slide'}
      accessibilityViewIsModal
      onRequestClose={onClose}
      testID={`${testID}-modal`}
    >
      <SafeAreaView
        testID={testID}
        edges={['top', 'bottom']}
        style={[styles.fill, { backgroundColor: palette.background }]}
      >
        <View style={[styles.bar, { borderBottomColor: palette.border }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            onPress={onClose}
            style={styles.back}
          >
            <Text tone="accent">{copy.futureBack}</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>{children}</ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { paddingHorizontal: space.lg, borderBottomWidth: StyleSheet.hairlineWidth },
  back: { minHeight: MIN_TAP, minWidth: MIN_TAP, justifyContent: 'center', alignSelf: 'flex-start' },
  scroll: { padding: space.lg, paddingBottom: space.xl },
});
