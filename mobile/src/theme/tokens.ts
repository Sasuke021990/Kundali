/**
 * Colour and spacing tokens. Kept free of React Native imports so they can be
 * read by plain tests.
 *
 * Light is ivory, dark is indigo, and the accent is saffron or gold (design
 * decision D5). Every text colour clears 4.5:1 against both surfaces.
 */

export interface Palette {
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  accent: string;
  accentFill: string;
  onAccent: string;
  border: string;
  danger: string;
}

export type ThemeMode = 'light' | 'dark';

export const palettes: Record<ThemeMode, Palette> = {
  light: {
    background: '#FBF6EA',
    surface: '#FFFDF7',
    text: '#2A2118',
    textMuted: '#6B5D4B',
    accent: '#9A4F00',
    accentFill: '#F29A1F',
    onAccent: '#2A2118',
    border: '#E4D8BF',
    danger: '#9B1C1C',
  },
  dark: {
    background: '#14152E',
    surface: '#1E2044',
    text: '#F2EEE2',
    textMuted: '#B7B4CF',
    accent: '#F2B544',
    accentFill: '#F2B544',
    onAccent: '#14152E',
    border: '#35386A',
    danger: '#FF9B9B',
  },
};

/** The smallest a tap target may be, in points. */
export const MIN_TAP = 44;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const radius = { sm: 6, md: 10 } as const;
