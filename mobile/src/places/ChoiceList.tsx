import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import { MIN_TAP, radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Text } from '../ui/Text';

export interface Choice {
  value: string;
  label: string;
}

export interface ChoiceListProps {
  label: string;
  choices: Choice[];
  value: string | null;
  onChange(value: string | null): void;
  /** Label of the chip that clears the choice. Left out, there is no such chip. */
  anyLabel?: string;
  /** Shows only the chosen chip until the reader asks to change it. */
  collapsible?: boolean;
}

/** A labelled row of chips. Every chip is at least 44 points high. */
export function ChoiceList({
  label,
  choices,
  value,
  onChange,
  anyLabel,
  collapsible = false,
}: ChoiceListProps) {
  const { palette } = useTheme();
  const [open, setOpen] = useState(false);
  const chosen = choices.find((choice) => choice.value === value) ?? null;
  const collapsed = collapsible && !open && chosen !== null;
  const shown = collapsed ? [chosen] : choices;

  if (choices.length === 0) return null;

  return (
    <View style={styles.group}>
      <Text variant="label" tone="muted">
        {label}
      </Text>
      <View style={styles.row}>
        {anyLabel && !collapsed ? (
          <Chip label={anyLabel} selected={value === null} onPress={() => onChange(null)} />
        ) : null}
        {shown.map((choice) => (
          <Chip
            key={choice.value}
            label={choice.label}
            selected={choice.value === value}
            onPress={() => {
              onChange(choice.value);
              setOpen(false);
            }}
          />
        ))}
        {collapsed ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => setOpen(true)}
            style={styles.change}
          >
            <Text tone="accent">{copy.placeChange}</Text>
          </Pressable>
        ) : null}
      </View>
      {collapsed ? null : (
        <View accessible={false} style={[styles.rule, { backgroundColor: palette.border }]} />
      )}
    </View>
  );
}

function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress(): void;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderColor: selected ? palette.accent : palette.border,
          backgroundColor: selected ? palette.surface : 'transparent',
        },
      ]}
    >
      <Text tone={selected ? 'accent' : 'body'}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    minHeight: MIN_TAP,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  change: { minHeight: MIN_TAP, justifyContent: 'center', paddingHorizontal: space.md },
  rule: { height: StyleSheet.hairlineWidth },
});
