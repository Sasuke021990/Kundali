import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import * as ReactNative from 'react-native';

import { ThemeProvider, useTheme } from '../ThemeProvider';

function Probe() {
  const { palette } = useTheme();
  return <Text>{palette.background}</Text>;
}

it('stays light when the phone is set to dark', async () => {
  const spy = jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
  await render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  expect(screen.getByText('#FFFFFF')).toBeTruthy();
  spy.mockRestore();
});
