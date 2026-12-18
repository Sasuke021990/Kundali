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
  'area-self-male': require('../../assets/illustrations/area-self-male.webp'),
  'area-self-female': require('../../assets/illustrations/area-self-female.webp'),
  'area-money': require('../../assets/illustrations/area-money.webp'),
  'area-home': require('../../assets/illustrations/area-home.webp'),
  'area-partnership': require('../../assets/illustrations/area-partnership.webp'),
  'area-career-male': require('../../assets/illustrations/area-career-male.webp'),
  'area-career-female': require('../../assets/illustrations/area-career-female.webp'),
  'area-health-male': require('../../assets/illustrations/area-health-male.webp'),
  'area-health-female': require('../../assets/illustrations/area-health-female.webp'),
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
