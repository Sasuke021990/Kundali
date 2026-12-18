import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import type { AreaVerdict } from '../domain/rules/verdict';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TAP, radius, space, tiles } from '../theme/tokens';
import { AREA_BAND_WORD } from './AreaCard';
import { AREA_LOOK, areaPicture } from './areaLook';
import type { Sex } from '../store/store';
import { Illustration } from './Illustration';
import { Text } from './Text';
import { Tile } from './Tile';

export interface AreaTileProps {
  verdict: AreaVerdict;
  /** The shown profile's sex, which picks the picture of a person. */
  sex: Sex | null;
  /** True while a running period works through the area. */
  live: boolean;
  onOpen(): void;
}

/**
 * One life area on the Life grid: its picture, its name and the plain word
 * for where it stands, with a pill while a period works through it. A tap
 * opens the area in full.
 */
export function AreaTile({ verdict, sex, live, onOpen }: AreaTileProps) {
  const { palette } = useTheme();
  const look = AREA_LOOK[verdict.area];
  const picture = areaPicture(verdict.area, sex);
  const id = `area-tile-${verdict.area}`;
  const band = AREA_BAND_WORD[verdict.band];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[look.title, band, live ? copy.areaActivePill : null]
        .filter(Boolean)
        .join(', ')}
      onPress={onOpen}
      style={({ pressed }) => [styles.press, { opacity: pressed ? 0.8 : 1 }]}
    >
      <Tile tone={look.tone} testID={id} style={styles.tile}>
        {picture ? (
          <Illustration name={picture} size={88} style={styles.picture} />
        ) : (
          <View
            testID={`${id}-icon`}
            style={styles.icon}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Ionicons name={look.icon} size={40} color={tiles[look.tone].title} accessible={false} />
          </View>
        )}
        <Text variant="title" style={styles.centred}>
          {look.title}
        </Text>
        <Text tone="muted" style={[styles.band, styles.centred]}>
          {band}
        </Text>
        {live ? (
          <View style={[styles.pill, { backgroundColor: palette.accentFill }]}>
            <Text variant="label" tone="onAccent">
              {copy.areaActivePill}
            </Text>
          </View>
        ) : null}
      </Tile>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  press: { flexGrow: 1, flexBasis: '45%', minHeight: MIN_TAP },
  tile: { flex: 1, alignItems: 'center' },
  picture: { alignSelf: 'center' },
  centred: { textAlign: 'center' },
  icon: {
    width: 88,
    height: 88,
    alignSelf: 'center',
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  band: { fontWeight: '700' },
  pill: {
    alignSelf: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
});
