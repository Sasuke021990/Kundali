import { Text as Native, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';

export type TextTone = 'body' | 'muted' | 'danger' | 'accent' | 'onAccent';
// Not called `role`: React Native's TextProps already has a `role` for accessibility.
export type TextVariant = 'heading' | 'title' | 'body' | 'label';

export interface AppTextProps extends TextProps {
  tone?: TextTone;
  variant?: TextVariant;
}

const SIZES: Record<TextVariant, TextStyle> = {
  heading: { fontSize: 26, fontWeight: '600' },
  title: { fontSize: 19, fontWeight: '600' },
  body: { fontSize: 16 },
  label: { fontSize: 13, fontWeight: '600', letterSpacing: 0.4 },
};

/**
 * Text in the app's colours. Font scaling is left on, so the reader's own text
 * size setting is respected.
 */
export function Text({ tone = 'body', variant = 'body', style, ...rest }: AppTextProps) {
  const { palette, headingFont } = useTheme();
  const colours: Record<TextTone, string> = {
    body: palette.text,
    muted: palette.textMuted,
    danger: palette.danger,
    accent: palette.accent,
    onAccent: palette.onAccent,
  };
  const serif = variant === 'heading' || variant === 'title' ? { fontFamily: headingFont } : null;
  return <Native style={[SIZES[variant], serif, { color: colours[tone] }, style]} {...rest} />;
}
