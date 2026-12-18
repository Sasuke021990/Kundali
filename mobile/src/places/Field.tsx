import { StyleSheet, TextInput } from 'react-native';

import { MIN_TAP, radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';

export interface FieldProps {
  label: string;
  value: string;
  onChangeText(text: string): void;
  invalid?: boolean;
  autoCapitalize?: 'none' | 'words';
  keyboardType?: 'default' | 'numbers-and-punctuation';
  testID?: string;
}

/** One line of text, named by its own placeholder. */
export function Field({ label, invalid = false, ...rest }: FieldProps) {
  const { palette } = useTheme();
  return (
    <TextInput
      accessibilityLabel={label}
      aria-invalid={invalid}
      placeholder={label}
      placeholderTextColor={palette.textMuted}
      autoCorrect={false}
      style={[
        styles.field,
        {
          color: palette.text,
          backgroundColor: palette.surface,
          borderColor: palette.danger,
          borderWidth: invalid ? 1.5 : 0,
        },
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: MIN_TAP,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    fontSize: 16,
  },
});
