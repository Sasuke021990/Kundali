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

const show = async (now = '2026-12-07T09:00:00+05:30') => {
  await render(
    <ThemeProvider>
      <WindowList windows={WINDOWS} now={new Date(now)} />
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

const MEANS = [
  ['rahu_kaalam', copy.todayRahuMeans],
  ['yamaganda', copy.todayYamagandaMeans],
  ['gulika_kaalam', copy.todayGulikaMeans],
] as const;

it('says what each window is, and what it is avoided for, while it is ahead', async () => {
  const list = await show('2026-12-07T07:00:00+05:30');
  for (const [key, means] of MEANS) {
    expect(within(list.getByTestId(`window-${key}`)).getByText(means)).toBeTruthy();
    expect(means.match(/\.(\s|$)/g)).toHaveLength(2);
  }
});

it('explains each window without leaning on another, which may have folded away', () => {
  for (const [, means] of MEANS) {
    expect(means).not.toMatch(/\b(another|again|same way|also|too)\b/i);
  }
});

it('goes on explaining the one that is running', async () => {
  const list = await show('2026-12-07T09:00:00+05:30');
  const rahu = within(list.getByTestId('window-rahu_kaalam'));
  expect(rahu.getByText(copy.todayNow)).toBeTruthy();
  expect(rahu.getByText(copy.todayRahuMeans)).toBeTruthy();
});

it('folds a window that is over back to its name and its times', async () => {
  const list = await show('2026-12-07T10:00:00+05:30');
  const rahu = within(list.getByTestId('window-rahu_kaalam'));
  expect(rahu.getByText(copy.todayRahu)).toBeTruthy();
  expect(rahu.getByText(copy.todayEnded)).toBeTruthy();
  expect(rahu.queryByText(copy.todayRahuMeans)).toBeNull();
  // The two still to come keep theirs.
  expect(list.getByText(copy.todayYamagandaMeans)).toBeTruthy();
  expect(list.getByText(copy.todayGulikaMeans)).toBeTruthy();
});

it('agrees with what the tap says about the same window', () => {
  // The card said "journeys" and the sheet said why the app draws the row.
  expect(GLOSSARY.yamaganda.why).toMatch(/journeys/);
  expect(GLOSSARY.gulikaKaalam.why).toMatch(/mildest of the three/);
});
