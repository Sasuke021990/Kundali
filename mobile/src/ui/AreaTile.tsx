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
 * One life area on the Life list, closed, a row of its own: its picture, then
 * its name and the plain word for where it stands beside it, with a pill while
 * a period works through it, and an arrow pointing down. A tap opens the area
 * in place, where this tile was.
 *
 * A row and not half of one: in a half-width tile a long name such as
 * Partnership broke mid-word at the larger text sizes.
 */
export function AreaTile({ verdict, sex, live, onOpen }: AreaTileProps) {
  const { palette } = useTheme();
  const look = AREA_LOOK[verdict.area];
  const picture = areaPicture(verdict.area, sex);
  const id = `area-tile-${verdict.area}`;
  const band = AREA_BAND_WORD[verdict.band];
  return (
    <Tile tone={look.tone} testID={id} style={styles.tile}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: false }}
        accessibilityLabel={[look.title, band, live ? copy.areaActivePill : null]
          .filter(Boolean)
          .join(', ')}
        onPress={onOpen}
        testID={`${id}-press`}
        style={({ pressed }) => [styles.press, { opacity: pressed ? 0.8 : 1 }]}
      >
        {picture ? (
          <Illustration name={picture} size={88} />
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
        <View style={styles.words}>
          <Text variant="title">{look.title}</Text>
          <Text tone="muted" style={styles.band}>
            {band}
          </Text>
          {live ? (
            <View style={[styles.pill, { backgroundColor: palette.accentFill }]}>
              <Text variant="label" tone="onAccent">
                {copy.areaActivePill}
              </Text>
            </View>
          ) : null}
        </View>
        <Ionicons
          name="chevron-down"
          size={24}
          color={tiles[look.tone].title}
          accessible={false}
          importantForAccessibility="no"
        />
      </Pressable>
    </Tile>
  );
}

const styles = StyleSheet.create({
  // The row carries the padding, so the whole coloured box answers a tap.
  tile: { padding: 0 },
  press: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    minHeight: MIN_TAP,
  },
  words: { flex: 1, gap: space.xs },
  icon: {
    width: 88,
    height: 88,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  band: { fontWeight: '700' },
  pill: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
});
