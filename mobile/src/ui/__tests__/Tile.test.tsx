import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { palette, tiles } from '../../theme/tokens';
import { Text } from '../Text';
import { Tile } from '../Tile';

function colourOf(label: string) {
  return StyleSheet.flatten(screen.getByText(label).props.style).color;
}

it('fills with its pastel, and gives its text the tile’s own darker shades', async () => {
  await render(
    <>
      <Tile tone="mint" testID="tile">
        <Text>Main</Text>
        <Text tone="muted">Quiet</Text>
        <Text tone="accent">Link</Text>
      </Tile>
      <Text>Outside</Text>
    </>,
  );
  expect(StyleSheet.flatten(screen.getByTestId('tile').props.style).backgroundColor).toBe(
    tiles.mint.fill,
  );
  expect(colourOf('Main')).toBe(tiles.mint.title);
  expect(colourOf('Quiet')).toBe(tiles.mint.body);
  expect(colourOf('Link')).toBe(palette.accent);
  expect(colourOf('Outside')).toBe(palette.text);
});
