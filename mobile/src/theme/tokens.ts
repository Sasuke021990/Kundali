/**
 * Colour, type and spacing tokens. Kept free of React Native imports so they
 * can be read by plain tests.
 *
 * The pastel restyle (docs/superpowers/specs/2026-12-18-pastel-restyle-design.md):
 * a white page, deep indigo text, and seven pastel tiles whose text is a darker
 * shade of the tile's own colour. Light only: the phone's dark setting is not
 * followed. Every text colour clears 4.5:1 on every background it can sit on.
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
  /** Chart house lines: a graphic, so 3:1 on the page rather than 4.5:1. */
  line: string;
  danger: string;
}

export const palette: Palette = {
  background: '#FFFFFF',
  surface: '#F7F6FB',
  text: '#26215C',
  textMuted: '#5F5E7A',
  accent: '#534AB7',
  accentFill: '#534AB7',
  onAccent: '#FFFFFF',
  border: '#E4E2F0',
  line: '#8F88E0',
  danger: '#9B1C1C',
};

export type TileTone = 'lavender' | 'mint' | 'butter' | 'peach' | 'pink' | 'sky' | 'green';

export interface TileColours {
  fill: string;
  title: string;
  body: string;
}

export const tiles: Record<TileTone, TileColours> = {
  lavender: { fill: '#EEEDFE', title: '#3C3489', body: '#534AB7' },
  mint: { fill: '#E1F5EE', title: '#085041', body: '#0F6E56' },
  butter: { fill: '#FAEEDA', title: '#633806', body: '#854F0B' },
  peach: { fill: '#FAECE7', title: '#712B13', body: '#993C1D' },
  pink: { fill: '#FBEAF0', title: '#72243E', body: '#993556' },
  sky: { fill: '#E6F1FB', title: '#0C447C', body: '#185FA5' },
  green: { fill: '#EAF3DE', title: '#27500A', body: '#3B6D11' },
};

/**
 * Font families, by the names `useFonts` registers them under. Each weight of
 * Nunito Sans is its own family, because Android drops a custom font when a
 * weight is asked of a family that has only one face.
 */
export const fonts = {
  heading: 'VarelaRound_400Regular',
  body: 'NunitoSans_400Regular',
  semibold: 'NunitoSans_600SemiBold',
  bold: 'NunitoSans_700Bold',
} as const;

/** The smallest a tap target may be, in points. */
export const MIN_TAP = 44;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const radius = { sm: 12, md: 20, lg: 28, pill: 999 } as const;

/** The one soft shadow tiles and cards lift on. */
export const shadow = {
  shadowColor: '#26215C',
  shadowOpacity: 0.07,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;
