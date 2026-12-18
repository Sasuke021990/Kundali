import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';

import { ThemeProvider } from '../../theme/ThemeProvider';
import { FullSheet } from '../FullSheet';
import { Term } from '../Term';

function motion(reduced: boolean) {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduced);
}

afterEach(() => {
  jest.restoreAllMocks();
});

async function sheet() {
  await render(
    <ThemeProvider>
      <FullSheet visible onClose={jest.fn()} backLabel="Back" testID="sheet">
        {null}
      </FullSheet>
    </ThemeProvider>,
  );
  return screen.getByTestId('sheet-modal');
}

async function term() {
  await render(
    <ThemeProvider>
      <Term name="house">house</Term>
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByRole('button', { name: 'house' }));
  return screen.getByTestId('term-modal');
}

it('slides a full sheet in when motion is allowed', async () => {
  motion(false);
  expect((await sheet()).props.animationType).toBe('slide');
});

it('opens a full sheet at once when the phone asks for reduced motion', async () => {
  motion(true);
  expect((await sheet()).props.animationType).toBe('none');
});

it('fades a term in when motion is allowed', async () => {
  motion(false);
  expect((await term()).props.animationType).toBe('fade');
});

it('opens a term at once when the phone asks for reduced motion', async () => {
  motion(true);
  expect((await term()).props.animationType).toBe('none');
});
