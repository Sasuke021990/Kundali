import { useState } from 'react';
import { Modal, Pressable, StyleSheet } from 'react-native';

import { copy } from '../copy';
import { GLOSSARY, type GlossaryKey } from '../copy/glossary';
import { MIN_TAP, radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from './Button';
import { Text } from './Text';
import { useReducedMotion } from './useReducedMotion';

export interface TermProps {
  name: GlossaryKey;
  /** The word itself: what a screen reader says, and what the sheet is titled. */
  children: string;
  /** What to print in its place, where the word sits in brackets. */
  shown?: string;
}

/**
 * A word the reader can tap to find out what it means.
 *
 * The app shows the term itself rather than replacing it with a paraphrase:
 * the vocabulary is what the chart is actually made of, and a reader who wants
 * to check it against another source needs the real word. Tapping explains it.
 */
export function Term({ name, children, shown = children }: TermProps) {
  const [open, setOpen] = useState(false);
  const { palette } = useTheme();
  const reduced = useReducedMotion();
  const entry = GLOSSARY[name];
  // A reason may name a technique the glossary has not covered yet. That costs
  // the reader a tap, never the screen: without this the modal would read
  // `entry.what` off undefined and take the whole card down with it.
  if (!entry) {
    return <Text>{shown}</Text>;
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={children}
        accessibilityHint={copy.termHint}
        onPress={() => setOpen(true)}
        style={styles.target}
      >
        <Text tone="accent" style={styles.word}>
          {shown}
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType={reduced ? 'none' : 'fade'}
        testID="term-modal"
        accessibilityViewIsModal
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          // Dismissal for a sighted reader. A screen reader is given the close
          // button instead, so neither this nor the sheet below is announced:
          // both are layout, and an unlabelled element in the way of the
          // definition is worse than no gesture.
          accessible={false}
          style={styles.backdrop}
          onPress={() => setOpen(false)}
        >
          <Pressable
            accessible={false}
            style={[styles.sheet, { backgroundColor: palette.surface, borderColor: palette.border }]}
            // Swallows a tap on the sheet, so only the backdrop closes it.
            onPress={() => undefined}
          >
            <Text variant="title" accessibilityRole="header">
              {children}
            </Text>
            <Text>{entry.what}</Text>
            <Text tone="muted">{entry.why}</Text>
            <Button title={copy.termClose} variant="quiet" onPress={() => setOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  target: { minHeight: MIN_TAP, minWidth: MIN_TAP, justifyContent: 'center' },
  word: { textDecorationLine: 'underline' },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  sheet: {
    gap: space.md,
    padding: space.lg,
    borderTopLeftRadius: radius.md,
    borderTopRightRadius: radius.md,
    borderWidth: 1,
  },
});
