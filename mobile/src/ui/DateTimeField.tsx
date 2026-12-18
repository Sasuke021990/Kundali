import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { MIN_TAP, radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from './Text';

export interface DateTimeFieldProps {
  label: string;
  mode: 'date' | 'time';
  /** What the reader has chosen, or null before they have. */
  value: Date | null;
  /** The chosen value in words, or the prompt to choose one. */
  display: string;
  onChange(value: Date): void;
  minimumDate?: Date;
  maximumDate?: Date;
}

/** Opens the operating system's own picker; shows the choice in words. */
export function DateTimeField({
  label,
  mode,
  value,
  display,
  onChange,
  minimumDate,
  maximumDate,
}: DateTimeFieldProps) {
  const { palette } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.group}>
      <Text variant="label" tone="muted">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={[styles.field, { backgroundColor: palette.surface }]}
      >
        <Text tone={value ? 'body' : 'muted'}>{display}</Text>
      </Pressable>
      {open ? (
        <DateTimePicker
          testID={`${mode}-picker`}
          mode={mode}
          value={value ?? new Date(2000, 0, 1)}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={(event, picked) => {
            // Android closes its own dialog; iOS keeps the wheel on the page.
            if (Platform.OS !== 'ios') setOpen(false);
            // A cancelled Android dialog still reports the value the picker
            // opened with, so only an actual choice may be taken.
            if (event.type === 'set' && picked) onChange(picked);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  field: {
    minHeight: MIN_TAP,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderWidth: 0,
    borderRadius: radius.sm,
  },
});
