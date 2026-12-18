import type { ImageSourcePropType } from 'react-native';

/**
 * The restyle's pictures, by name. Each file is in assets/illustrations, made
 * as docs/superpowers/specs/2026-12-18-illustration-prompts.md records.
 */
export const ILLUSTRATIONS = {
  welcome: require('../../assets/illustrations/welcome.webp'),
  today: require('../../assets/illustrations/today.webp'),
  future: require('../../assets/illustrations/future.webp'),
  match: require('../../assets/illustrations/match.webp'),
  'area-self': require('../../assets/illustrations/area-self.webp'),
  'area-money': require('../../assets/illustrations/area-money.webp'),
  'area-home': require('../../assets/illustrations/area-home.webp'),
  'area-partnership': require('../../assets/illustrations/area-partnership.webp'),
  'area-career': require('../../assets/illustrations/area-career.webp'),
  'area-health': require('../../assets/illustrations/area-health.webp'),
  'planet-surya': require('../../assets/illustrations/planet-surya.webp'),
  'planet-chandra': require('../../assets/illustrations/planet-chandra.webp'),
  'planet-mangala': require('../../assets/illustrations/planet-mangala.webp'),
  'planet-budha': require('../../assets/illustrations/planet-budha.webp'),
  'planet-guru': require('../../assets/illustrations/planet-guru.webp'),
  'planet-shukra': require('../../assets/illustrations/planet-shukra.webp'),
  'planet-shani': require('../../assets/illustrations/planet-shani.webp'),
  'planet-rahu': require('../../assets/illustrations/planet-rahu.webp'),
  'planet-ketu': require('../../assets/illustrations/planet-ketu.webp'),
} satisfies Record<string, ImageSourcePropType>;

export type IllustrationName = keyof typeof ILLUSTRATIONS;

export const ILLUSTRATION_NAMES = Object.keys(ILLUSTRATIONS) as IllustrationName[];
