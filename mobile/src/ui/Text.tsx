import { StyleSheet, Text as Native, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { fonts } from '../theme/tokens';
import { useTileColours } from './Tile';

export type TextTone = 'body' | 'muted' | 'danger' | 'accent' | 'onAccent';
// Not called `role`: React Native's TextProps already has a `role` for accessibility.
export type TextVariant = 'heading' | 'title' | 'body' | 'label';

export interface AppTextProps extends TextProps {
  tone?: TextTone;
  variant?: TextVariant;
}

const SIZES: Record<TextVariant, TextStyle> = {
  heading: { fontSize: 26, lineHeight: 32 },
  title: { fontSize: 19, lineHeight: 25 },
  body: { fontSize: 16, lineHeight: 23 },
  label: { fontSize: 13, letterSpacing: 0.4 },
};

/**
 * The family for a variant and the weight a style asks for. Varela Round has
 * one face, so a heading keeps it at any weight; Nunito Sans has a family per
 * weight, and the weight is turned into that family. The weight itself is then
 * dropped, because Android falls back to the system font when a weight is set
 * on a custom family.
 */
function familyFor(variant: TextVariant, weight: TextStyle['fontWeight']): string {
  if (variant === 'heading' || variant === 'title') return fonts.heading;
  const asked = weight === 'bold' ? 700 : weight === 'normal' ? 400 : Number(weight);
  if (asked >= 700) return fonts.bold;
  if (asked >= 600) return fonts.semibold;
  if (asked > 0) return fonts.body;
  return variant === 'label' ? fonts.bold : fonts.body;
}

/**
 * Text in the app's colours and fonts. Font scaling is left on, so the
 * reader's own text size setting is respected.
 */
export function Text({ tone = 'body', variant = 'body', style, ...rest }: AppTextProps) {
  const { palette } = useTheme();
  const tile = useTileColours();
  const colours: Record<TextTone, string> = {
    body: tile?.title ?? palette.text,
    muted: tile?.body ?? palette.textMuted,
    danger: palette.danger,
    accent: palette.accent,
    onAccent: palette.onAccent,
  };
  const { fontWeight, ...flat } = StyleSheet.flatten([SIZES[variant], { color: colours[tone] }, style]) ?? {};
  return <Native style={[flat, { fontFamily: familyFor(variant, fontWeight) }]} {...rest} />;
}
