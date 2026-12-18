import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import { copy } from '../copy';
import type { AreaId } from '../domain/rules/areas';
import type { Sex } from '../store/store';
import type { TileTone } from '../theme/tokens';
import type { IllustrationName } from './illustrations';

export interface AreaLook {
  title: string;
  tone: TileTone;
  /**
   * One picture, or a male and a female one for an area drawn as one person;
   * the icon stands in while the profile's sex is not known.
   */
  picture: IllustrationName | { male: IllustrationName; female: IllustrationName };
  icon: ComponentProps<typeof Ionicons>['name'];
}

/** How each life area looks: its name, its tile colour and its picture. */
export const AREA_LOOK: Record<AreaId, AreaLook> = {
  self: {
    title: copy.areaSelf,
    tone: 'mint',
    picture: { male: 'area-self-male', female: 'area-self-female' },
    icon: 'person-outline',
  },
  money: { title: copy.areaMoney, tone: 'butter', picture: 'area-money', icon: 'wallet-outline' },
  home: { title: copy.areaHome, tone: 'peach', picture: 'area-home', icon: 'home-outline' },
  partnership: {
    title: copy.areaPartnership,
    tone: 'pink',
    picture: 'area-partnership',
    icon: 'heart-outline',
  },
  career: {
    title: copy.areaCareer,
    tone: 'sky',
    picture: { male: 'area-career-male', female: 'area-career-female' },
    icon: 'briefcase-outline',
  },
  health: {
    title: copy.areaHealth,
    tone: 'green',
    picture: { male: 'area-health-male', female: 'area-health-female' },
    icon: 'leaf-outline',
  },
};

/**
 * The picture an area shows for a profile of this sex: its one picture, the
 * matching one of a pair, or null while the sex is not known.
 */
export function areaPicture(area: AreaId, sex: Sex | null): IllustrationName | null {
  const { picture } = AREA_LOOK[area];
  if (typeof picture === 'string') return picture;
  return sex ? picture[sex] : null;
}
