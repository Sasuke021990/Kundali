import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { copy } from '../copy';
import { MIN_TAP, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { DayCard, type DayCardProps } from './DayCard';
import { Text } from './Text';

export interface DaySheetProps extends DayCardProps {
  visible: boolean;
  onClose(): void;
}

/**
 * The day tapped on the calendar, opened over the whole screen.
 *
 * It pops up the moment a date is tapped, so the plan is in front of the
 * reader without scrolling past the rest of the tab to find it. Back at the
 * top returns to the calendar, as does the phone's own back button
 * (`onRequestClose`). The day's text can run long once More details is open,
 * so it scrolls under a Back bar that stays put.
 */
export function DaySheet({ visible, onClose, ...day }: DaySheetProps) {
  const { palette } = useTheme();
  return (
    <Modal visible={visible} animationType="slide" accessibilityViewIsModal onRequestClose={onClose}>
      <SafeAreaView
        testID="day-sheet"
        edges={['top', 'bottom']}
        style={[styles.fill, { backgroundColor: palette.background }]}
      >
        <View style={[styles.bar, { borderBottomColor: palette.border }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={copy.futureBackLabel}
            onPress={onClose}
            style={styles.back}
          >
            <Text tone="accent">{copy.futureBack}</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.scroll}>
          <DayCard {...day} />
        </ScrollView>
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
