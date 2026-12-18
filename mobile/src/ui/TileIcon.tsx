import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { palette, radius } from '../theme/tokens';
import { useTileColours } from './Tile';

export type IconName = ComponentProps<typeof Ionicons>['name'];

/**
 * An outline icon in a white circle, drawn in the tile's own darker shade.
 * The words beside it carry the meaning, so a screen reader skips it.
 */
export function TileIcon({ name, testID }: { name: IconName; testID?: string }) {
  const colours = useTileColours();
  return (
    <View
      testID={testID}
      style={styles.icon}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Ionicons name={name} size={20} color={colours?.title ?? palette.accent} accessible={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
