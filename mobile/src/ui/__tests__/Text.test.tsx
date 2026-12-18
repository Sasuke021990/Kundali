import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { fonts } from '../../theme/tokens';
import { Text } from '../Text';

function styleOf(label: string) {
  return StyleSheet.flatten(screen.getByText(label).props.style);
}

describe('the restyle fonts', () => {
  it('sets headings and titles in Varela Round', async () => {
    await render(
      <>
        <Text variant="heading">Big</Text>
        <Text variant="title">Middle</Text>
      </>,
    );
    expect(styleOf('Big').fontFamily).toBe(fonts.heading);
    expect(styleOf('Middle').fontFamily).toBe(fonts.heading);
  });

  it('sets body text in Nunito Sans, and labels in its bold face', async () => {
    await render(
      <>
        <Text>Plain</Text>
        <Text variant="label">Small</Text>
      </>,
    );
    expect(styleOf('Plain').fontFamily).toBe(fonts.body);
    expect(styleOf('Small').fontFamily).toBe(fonts.bold);
  });

  it('turns a weight asked for in a style into the face that has it', async () => {
    // Android drops a custom font when a weight is set on a family with only
    // one face, so the weight becomes the family instead.
    await render(
      <>
        <Text style={{ fontWeight: '600' }}>Semi</Text>
        <Text style={{ fontWeight: 'bold' }}>Strong</Text>
        <Text variant="title" style={{ fontWeight: '700' }}>Round</Text>
      </>,
    );
    expect(styleOf('Semi')).toMatchObject({ fontFamily: fonts.semibold });
    expect(styleOf('Semi').fontWeight).toBeUndefined();
    expect(styleOf('Strong')).toMatchObject({ fontFamily: fonts.bold });
    expect(styleOf('Round')).toMatchObject({ fontFamily: fonts.heading });
    expect(styleOf('Round').fontWeight).toBeUndefined();
  });
});
