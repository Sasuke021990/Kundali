import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import dayFixture from '../../api/__fixtures__/panchanga-day.json';
import type { PanchangaResult } from '../../api/client';
import { copy } from '../../copy';
import { GLOSSARY } from '../../copy/glossary';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { WindowList } from '../WindowList';

const WINDOWS = (dayFixture.body.result as unknown as PanchangaResult).daily_panchanga!
  .inauspicious_windows;

const show = async () => {
  await render(
    <ThemeProvider>
      <WindowList windows={WINDOWS} now={new Date('2026-12-07T09:00:00+05:30')} />
    </ThemeProvider>,
  );
  return within(screen.getByTestId('windows'));
};

it('lets the reader look up every window it names', async () => {
  const list = await show();

  for (const [name, entry] of [
    [copy.todayRahu, GLOSSARY.rahuKaalam],
    [copy.todayYamaganda, GLOSSARY.yamaganda],
    [copy.todayGulika, GLOSSARY.gulikaKaalam],
  ] as const) {
    await fireEvent.press(list.getByText(name));
    expect(screen.getByText(entry.what)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: copy.termClose }));
  }
});

it('heads the card, so the reader can move to it', async () => {
  await show();
  expect(screen.getByRole('header', { name: copy.todayWindows })).toBeTruthy();
});
