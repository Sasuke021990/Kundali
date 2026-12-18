import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import forecastFixture from '../../api/__fixtures__/forecast.json';
import type { ForecastResult } from '../../api/client';
import { copy } from '../../copy';
import { leanFor } from '../../domain/dayPlan';
import { readForecastDays } from '../../domain/futureDay';
import { describeDate } from '../../domain/time';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { palette, tiles } from '../../theme/tokens';
import { DaysAhead } from '../DaysAhead';

const FORECAST = forecastFixture.body.result as unknown as ForecastResult;
const DAYS = readForecastDays(FORECAST);
const VERDICTS = [{ area: 'self', band: 'strong' }] as Parameters<typeof leanFor>[1];

async function show(today = '2026-12-10', days = DAYS) {
  await render(
    <ThemeProvider>
      <DaysAhead days={days} today={today} leanOf={(house) => leanFor(house, VERDICTS)} />
    </ThemeProvider>,
  );
}

const card = () => within(screen.getByTestId('day-card'));

/** Taps a date on the calendar, which opens its day over the calendar. */
async function tap(date: string) {
  await fireEvent.press(screen.getByLabelText(new RegExp(`^${describeDate(date)}, `)));
}

it('names the card and the month, and labels each date with its verdict', async () => {
  await show();
  expect(screen.getByRole('header', { name: copy.futureDaysName })).toBeTruthy();
  expect(screen.getByText('December 2026')).toBeTruthy();
  expect(screen.getByLabelText('18 December 2026, a mixed day')).toBeTruthy();
  expect(screen.getByLabelText('13 December 2026, not a day for deciding')).toBeTruthy();
});

it('greys the days the forecast does not cover, and the days already past', async () => {
  await show();
  const past = screen.getByLabelText('7 December 2026, outside the forecast');
  expect(past.props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));
  expect(screen.getByLabelText('25 December 2026, outside the forecast')).toBeTruthy();
});

it('shows no day until a date is tapped', async () => {
  await show('2026-12-18');
  expect(screen.getByText(copy.futureTapHint)).toBeTruthy();
  expect(screen.queryByTestId('day-card')).toBeNull();
  // Today is marked as today in what a screen reader says.
  expect(screen.getByLabelText('18 December 2026, a mixed day, today')).toBeTruthy();
});

it('opens the tapped day over the calendar, and Back returns to it', async () => {
  await show();
  await tap('2026-12-18');
  const sheet = within(screen.getByTestId('day-sheet'));
  expect(sheet.getByRole('header', { name: copy.futureDayName })).toBeTruthy();
  expect(sheet.getByText('Friday, 18 December 2026')).toBeTruthy();

  await fireEvent.press(sheet.getByRole('button', { name: copy.futureBackLabel }));
  expect(screen.queryByTestId('day-sheet')).toBeNull();
  expect(screen.queryByTestId('day-card')).toBeNull();
  expect(screen.getByTestId('days-ahead')).toBeTruthy();
});

it('opens another day after going back', async () => {
  await show();
  await tap('2026-12-18');
  await fireEvent.press(screen.getByRole('button', { name: copy.futureBackLabel }));
  await tap('2026-12-13');
  expect(card().getByText('Sunday, 13 December 2026')).toBeTruthy();
});

it('shows the plan for the day that is tapped', async () => {
  await show();
  await tap('2026-12-18');

  expect(card().getByText('Friday, 18 December 2026')).toBeTruthy();
  expect(card().getByText(copy.bandMixed)).toBeTruthy();
  expect(
    card().getByText(
      'The setback star (Vipat) and Budha close to Surya make it mixed. It goes better when kept simple. Its attention leans towards the self, an area this chart supports strongly.',
    ),
  ).toBeTruthy();
  expect(card().getByText(copy.futurePlanGood)).toBeTruthy();
  expect(card().getByText('Plans with room to move')).toBeTruthy();
  expect(card().getByText(copy.futurePlanLater)).toBeTruthy();
  expect(card().getByText('Important talks, pitches or negotiations')).toBeTruthy();
  expect(card().getByText(copy.futurePlanHelps)).toBeTruthy();
  expect(card().getByText('Saying the important things twice')).toBeTruthy();
});

it('says when no good day falls inside the forecast', async () => {
  // Budha is close to Surya on every fixture day, so none of them is good.
  await show();
  await tap('2026-12-10');
  expect(card().getByText('No good day falls before 20 December 2026.')).toBeTruthy();
});

it('names the next good day when there is one', async () => {
  const days = DAYS.map((day) => (day.date === '2026-12-15' ? { ...day, band: 'good' as const } : day));
  await show('2026-12-10', days);
  await tap('2026-12-10');
  expect(card().getByText(copy.futureNextGood)).toBeTruthy();
  expect(card().getByText('Tuesday, 15 December 2026, for anything moved from this day.')).toBeTruthy();
});

it('names a slow planet changing sign by its Sanskrit rashi', async () => {
  const days = DAYS.map((day) =>
    day.date === '2026-12-18' ? { ...day, signChanges: [{ planet: 'Jupiter' as const, sign: 'Virgo' as const }] } : day,
  );
  await show('2026-12-18', days);
  await tap('2026-12-18');
  expect(card().getByText('Guru moves into Kanya on this day.')).toBeTruthy();
});

it('keeps the explanations behind More details', async () => {
  await show('2026-12-18');
  await tap('2026-12-18');
  expect(card().queryByText(copy.futureDetailTara)).toBeNull();

  await fireEvent.press(card().getByRole('button', { name: copy.futureMoreDetails }));

  expect(card().getByText(copy.futureDetailTara)).toBeTruthy();
  expect(card().getByText(/^Counted from the birth star, this day’s star is Vipat, the “setback” star\./)).toBeTruthy();
  expect(card().getByText(copy.futureDetailLean)).toBeTruthy();
  expect(card().getByText(/Over the long run, the Life tab finds this chart clearest about self and vitality\./)).toBeTruthy();
  expect(card().getByText(copy.futureDetailOutshone)).toBeTruthy();
  expect(card().getByRole('button', { name: 'Tara Bala' })).toBeTruthy();
  expect(card().getByRole('button', { name: 'Combust' })).toBeTruthy();
  expect(card().queryByText(copy.futureDetailChandrashtama)).toBeNull();
});

it('explains Chandra on the eighth on a day it applies', async () => {
  await show('2026-12-13');
  await tap('2026-12-13');
  await fireEvent.press(card().getByRole('button', { name: copy.futureMoreDetails }));
  expect(card().getByText(copy.futureDetailChandrashtama)).toBeTruthy();
  expect(card().getByText(copy.futureDetailChandrashtamaText)).toBeTruthy();
});

it('moves between the months the forecast covers, and no further', async () => {
  const days = [...DAYS, { ...DAYS[0]!, date: '2027-01-04' }];
  await show('2026-12-10', days);
  const prev = screen.getByRole('button', { name: copy.futurePrevMonth });
  expect(prev.props.accessibilityState).toEqual(expect.objectContaining({ disabled: true }));

  await fireEvent.press(screen.getByRole('button', { name: copy.futureNextMonth }));
  expect(screen.getByText('January 2027')).toBeTruthy();
  expect(screen.getByLabelText('4 January 2027, a mixed day')).toBeTruthy();
  expect(
    screen.getByRole('button', { name: copy.futureNextMonth }).props.accessibilityState,
  ).toEqual(expect.objectContaining({ disabled: true }));
});

it('gives every date a tap target of at least 44 points', async () => {
  await show();
  const cell = screen.getByLabelText('18 December 2026, a mixed day');
  expect(StyleSheet.flatten(cell.props.style).minHeight).toBeGreaterThanOrEqual(44);
});

it('explains its marks in a legend', async () => {
  await show();
  // Hidden from screen readers: each date already speaks its own verdict.
  const legend = within(screen.getByTestId('days-legend', { includeHiddenElements: true }));
  for (const word of [copy.bandGood, copy.bandMixed, copy.bandAvoidDeciding, copy.futureLegendOrdinary]) {
    expect(legend.getByText(word, { includeHiddenElements: true })).toBeTruthy();
  }
});

describe('the pastel calendar', () => {
  const fill = (date: string) =>
    StyleSheet.flatten(screen.getByTestId(`day-number-${date}`).props.style).backgroundColor;

  it('tints each date by its verdict, and fills today in indigo', async () => {
    await show('2026-12-10');
    expect(fill('2026-12-18')).toBe(tiles.butter.fill);
    expect(fill('2026-12-13')).toBe(tiles.peach.fill);
    expect(fill('2026-12-10')).toBe(palette.accentFill);
    const good = DAYS.map((day) => (day.date === '2026-12-15' ? { ...day, band: 'good' as const } : day));
    await show('2026-12-10', good);
    expect(fill('2026-12-15')).toBe(tiles.mint.fill);
  });

  it('sets the plan out in tiles, under a lavender head', async () => {
    const good = DAYS.map((day) => (day.date === '2026-12-20' ? { ...day, band: 'good' as const } : day));
    await show('2026-12-10', good);
    await tap('2026-12-18');
    const tone = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style).backgroundColor;
    expect(tone('day-card-head')).toBe(tiles.lavender.fill);
    expect(tone('day-plan-good')).toBe(tiles.mint.fill);
    expect(tone('day-plan-helps')).toBe(tiles.sky.fill);
    expect(within(screen.getByTestId('day-plan-good')).getByText(copy.futurePlanGood)).toBeTruthy();
    expect(within(screen.getByTestId('day-next-good')).getByText(/Sunday, 20 December 2026/)).toBeTruthy();
  });
});

it('lets a date grow with large text, and keeps it inside its column', async () => {
  await show();
  const circle = screen.getByTestId('day-number-2026-12-15');
  const style = StyleSheet.flatten(circle.props.style);
  expect(style.height).toBeUndefined();
  expect(style.minHeight).toBe(32);
  expect(within(circle).getByText('15').props.maxFontSizeMultiplier).toBe(1.4);
});
