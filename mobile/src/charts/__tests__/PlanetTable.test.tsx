import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { copy } from '../../copy';
import { GLOSSARY } from '../../copy/glossary';
import { CHART } from '../../domain/__tests__/fakeApi';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { PlanetTable } from '../PlanetTable';

const show = async () => {
  await render(
    <ThemeProvider>
      <PlanetTable chart={CHART} />
    </ThemeProvider>,
  );
  return within(screen.getByTestId('planet-table'));
};

it('lets the reader look up "pada", which it prints nine times', async () => {
  const table = await show();

  await fireEvent.press(table.getAllByText(copy.chartPada)[0]!);
  expect(screen.getByText(GLOSSARY.pada.what)).toBeTruthy();
});

it('lets the reader look up the marks it puts on a planet', async () => {
  const table = await show();

  await fireEvent.press(table.getAllByText(copy.chartRetrograde)[0]!);
  expect(screen.getByText(GLOSSARY.retrograde.what)).toBeTruthy();
});
