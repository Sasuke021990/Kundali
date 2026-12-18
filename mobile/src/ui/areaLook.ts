import type Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

import { copy } from '../copy';
import type { AreaId } from '../domain/rules/areas';
import type { TileTone } from '../theme/tokens';
import type { IllustrationName } from './illustrations';

export interface AreaLook {
  title: string;
  tone: TileTone;
  /** Null until the area has a picture of its own; its icon stands in. */
  picture: IllustrationName | null;
  icon: ComponentProps<typeof Ionicons>['name'];
}

/** How each life area looks: its name, its tile colour and its picture. */
export const AREA_LOOK: Record<AreaId, AreaLook> = {
  self: { title: copy.areaSelf, tone: 'mint', picture: 'area-self', icon: 'person-outline' },
  money: { title: copy.areaMoney, tone: 'butter', picture: 'area-money', icon: 'wallet-outline' },
  home: { title: copy.areaHome, tone: 'peach', picture: 'area-home', icon: 'home-outline' },
  partnership: {
    title: copy.areaPartnership,
    tone: 'pink',
    picture: 'area-partnership',
    icon: 'heart-outline',
  },
  career: { title: copy.areaCareer, tone: 'sky', picture: 'area-career', icon: 'briefcase-outline' },
  health: { title: copy.areaHealth, tone: 'green', picture: 'area-health', icon: 'leaf-outline' },
};
