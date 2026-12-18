import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { ThemeProvider } from '../../theme/ThemeProvider';
import { Screen, SCREEN_MAX_WIDTH } from '../Screen';
import { Text } from '../Text';

async function show() {
  await render(
    <ThemeProvider>
      <Screen title="A title">
        <Text>Body</Text>
      </Screen>
    </ThemeProvider>,
  );
  return screen.getByTestId('screen-scroll');
}

it('moves what is typed into above the iPhone keyboard', async () => {
  expect((await show()).props.automaticallyAdjustKeyboardInsets).toBe(true);
});

it('keeps lines to a readable width on a tablet, centred', async () => {
  await show();
  const body = StyleSheet.flatten(screen.getByTestId('screen-body').props.style);
  expect(SCREEN_MAX_WIDTH).toBe(640);
  expect(body.maxWidth).toBe(SCREEN_MAX_WIDTH);
  expect(body.width).toBe('100%');
  expect(body.alignSelf).toBe('center');
});
