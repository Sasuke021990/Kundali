import { render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { copy, TARA } from '../../copy';
import { GLOSSARY } from '../../copy/glossary';
import type { DayVerdict } from '../../domain/dayVerdict';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { VerdictBand } from '../VerdictBand';

const GOOD_DAY: DayVerdict = {
  band: 'good',
  reason: 'tara',
  term: 'taraBala',
  seen: [
    { name: 'chandrashtama', reason: 'chandrashtama', band: 'avoid-deciding', matched: false, term: 'chandrashtama' },
    { name: 'taraHard', reason: 'tara', band: 'mixed', matched: false, term: 'taraBala' },
    { name: 'window', reason: 'window', band: 'mixed', matched: false },
    { name: 'taraKind', reason: 'tara', band: 'good', matched: true, term: 'taraBala' },
    { name: 'ordinary', reason: 'ordinary', band: 'ordinary', matched: false },
  ],
};

const show = async (props: Partial<React.ComponentProps<typeof VerdictBand>> = {}) => {
  await render(
    <ThemeProvider>
      <VerdictBand verdict={GOOD_DAY} partial={false} {...props} />
    </ThemeProvider>,
  );
  return within(screen.getByTestId('day-band'));
};

it('says what the day is for', async () => {
  const band = await show();
  expect(band.getByText(copy.bandGood)).toBeTruthy();
});

it('says what today’s own value means, above what the word means', async () => {
  const band = await show({ means: TARA.SAMPAT });
  expect(band.getByText(TARA.SAMPAT)).toBeTruthy();
  expect(band.getByText(GLOSSARY.taraBala.why)).toBeTruthy();
});

it('says nothing in that slot when the deciding row has no value of its own', async () => {
  const band = await show();
  expect(band.queryByText(TARA.SAMPAT)).toBeNull();
  expect(band.getByText(GLOSSARY.taraBala.why)).toBeTruthy();
});

it('does not tell a reader with a profile to save their details', async () => {
  const band = await show();
  expect(band.queryByText(copy.todayAddDetails)).toBeNull();
});

it('heads the card with the section, and the word for the day follows', async () => {
  await show();
  expect(screen.getByRole('header', { name: copy.todayVerdictName })).toBeTruthy();
  expect(screen.getByText(copy.bandGood)).toBeTruthy();
});
