import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import type { AreaId } from '../domain/rules/areas';
import type { Sex } from '../store/store';
import { radius, tiles } from '../theme/tokens';
import { AREA_LOOK, areaPicture } from './areaLook';
import { Illustration } from './Illustration';

export interface AreaPictureProps {
  area: AreaId;
  sex: Sex | null;
  /** The tile's or card's own id; the frame is `${id}-picture`, the icon `${id}-icon`. */
  id: string;
}

/** The side of the frame, the same closed and open so the area does not jump. */
const SIZE = 88;

/**
 * An area's picture in one rounded white frame, closed or open.
 *
 * The pictures came out in three shapes: full squares with sharp corners,
 * cut-outs with rough edges, and loose objects with no edge at all. The frame
 * gives all of them the same outline. The icon that stands in while a
 * profile's sex is not known sits in the same frame.
 *
 * Hidden from a screen reader: the area's name beside it says what it is.
 */
export function AreaPicture({ area, sex, id }: AreaPictureProps) {
  const look = AREA_LOOK[area];
  const picture = areaPicture(area, sex);
  return (
    <View
      testID={`${id}-picture`}
      style={styles.frame}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {picture ? (
        <Illustration name={picture} size={SIZE} />
      ) : (
        <View testID={`${id}-icon`}>
          <Ionicons name={look.icon} size={40} color={tiles[look.tone].title} accessible={false} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: SIZE,
    height: SIZE,
    borderRadius: radius.md,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
