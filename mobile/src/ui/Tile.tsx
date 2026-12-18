import { createContext, useContext } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { radius, shadow, space, tiles, type TileColours, type TileTone } from '../theme/tokens';

const TileContext = createContext<TileColours | null>(null);

/** The colours of the tile a piece of text sits on, or null on the page. */
export function useTileColours(): TileColours | null {
  return useContext(TileContext);
}

export interface TileProps extends ViewProps {
  tone: TileTone;
  /** The large header cards get the larger corner. */
  large?: boolean;
}

/**
 * A pastel tile. Text inside takes the tile's own darker shades: body text
 * the title shade, muted text the body shade. Every pairing is held to 4.5:1
 * by the contrast test.
 */
export function Tile({ tone, large = false, style, ...rest }: TileProps) {
  return (
    <TileContext.Provider value={tiles[tone]}>
      <View
        style={[
          styles.tile,
          shadow,
          { backgroundColor: tiles[tone].fill, borderRadius: large ? radius.lg : radius.md },
          style,
        ]}
        {...rest}
      />
    </TileContext.Provider>
  );
}

const styles = StyleSheet.create({
  tile: { padding: space.lg, gap: space.sm },
});
