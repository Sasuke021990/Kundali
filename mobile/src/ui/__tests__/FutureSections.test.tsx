import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import forecastFixture from '../../api/__fixtures__/forecast.json';
import dashaFixture from '../../api/__fixtures__/dasha.json';
import type { DashaResult, ForecastResult } from '../../api/client';
import { copy } from '../../copy';
import type { DashaMahadasha } from '../../domain/dasha';
import { notableDates, type Notable } from '../../domain/future';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { DashaTimeline } from '../DashaTimeline';
import { NotableDates } from '../NotableDates';
import { SaturnCycles } from '../SaturnCycles';

const MAHADASHAS = (dashaFixture.body.result as unknown as DashaResult).mahadashas;
const FORECAST = forecastFixture.body.result as unknown as ForecastResult;
const SATURN = FORECAST.saturn_cycles;
const NOTABLES = notableDates(FORECAST, '2026-12-06');

async function show(node: React.ReactElement) {
  await render(<ThemeProvider>{node}</ThemeProvider>);
}

const timeline = (today = '2026-12-12') => (
  <DashaTimeline mahadashas={MAHADASHAS as DashaMahadasha[]} birthDate="1990-04-02" today={today} />
);

it('marks the chapter running today and opens it to its sub-periods', async () => {
  await show(timeline());
  const current = within(screen.getByTestId('mahadasha-Saturn'));
  expect(current.getByText(copy.futureRunningNow)).toBeTruthy();
  await fireEvent.press(current.getByRole('button'));
  expect(
    within(screen.getByTestId('dasha-timeline')).getAllByTestId(/^antardasha-/).length,
  ).toBeGreaterThan(0);
});

it('keeps one chapter open at a time', async () => {
  await show(timeline());
  await fireEvent.press(within(screen.getByTestId('mahadasha-Saturn')).getByRole('button'));
  await fireEvent.press(within(screen.getByTestId('mahadasha-Mercury')).getByRole('button'));
  const open = within(screen.getByTestId('dasha-timeline')).getAllByTestId(/^antardasha-/);
  // Mercury's nine, not Saturn's as well.
  expect(open).toHaveLength(9);
});

it('closes a chapter that is pressed again', async () => {
  await show(timeline());
  const row = within(screen.getByTestId('mahadasha-Saturn'));
  await fireEvent.press(row.getByRole('button'));
  await fireEvent.press(row.getByRole('button'));
  expect(
    within(screen.getByTestId('dasha-timeline')).queryAllByTestId(/^antardasha-/),
  ).toHaveLength(0);
});

it('dates the first chapter from the birth, never before it', async () => {
  await show(timeline());
  expect(screen.queryByText(/198\d/)).toBeNull();
});

it('decides the current chapter from today, not from the saved flag', async () => {
  // The fixture's is_current says Saturn. In 2040 it is Mercury's chapter,
  // and a cycle is cached for life, so the flag must not be what decides.
  await show(timeline('2040-01-01'));
  expect(within(screen.getByTestId('mahadasha-Mercury')).getByText(copy.futureRunningNow)).toBeTruthy();
  expect(within(screen.getByTestId('mahadasha-Saturn')).queryByText(copy.futureRunningNow)).toBeNull();
});

it('marks no chapter current when today is past the whole cycle', async () => {
  await show(timeline('2199-01-01'));
  expect(screen.queryByText(copy.futureRunningNow)).toBeNull();
});

it('gives every expander a tap target of at least 44 points', async () => {
  await show(timeline());
  for (const button of screen.getAllByRole('button')) {
    const flat = [button.props.style].flat(3).filter(Boolean) as Record<string, number>[];
    expect(flat.some((entry) => entry?.minHeight >= 44)).toBe(true);
  }
});

it('says the next three months look unremarkable when nothing is marked', async () => {
  await show(<NotableDates entries={[]} />);
  expect(screen.getByText(copy.futureNothingNotable)).toBeTruthy();
});

it('words a single day and a span differently', async () => {
  const entries: Notable[] = [
    { date: '2026-12-11', kind: 'peak', explain: 'taraBala' },
    { date: '2026-12-13', until: '2026-12-14', kind: 'chandrashtama', explain: 'chandrashtama' },
  ];
  await show(<NotableDates entries={entries} />);
  const card = within(screen.getByTestId('notable-dates'));
  expect(card.getByText(/11 December 2026/)).toBeTruthy();
  expect(card.getByText(/13 December 2026.*14 December 2026/)).toBeTruthy();
});

it('shows no daytime window anywhere', async () => {
  await show(<NotableDates entries={NOTABLES} />);
  expect(screen.queryByText(/\d{2}:\d{2}/)).toBeNull();
});

it('names a planet and the sign it arrives in', async () => {
  const entries: Notable[] = [
    { date: '2026-12-19', kind: 'sign-change', planet: 'Jupiter', sign: 'Taurus', explain: 'house' },
  ];
  await show(<NotableDates entries={entries} />);
  const card = within(screen.getByTestId('notable-dates'));
  expect(card.getByText(/Jupiter/)).toBeTruthy();
  expect(card.getByText(/Taurus/)).toBeTruthy();
});

it('makes every entry term tappable', async () => {
  await show(<NotableDates entries={NOTABLES} />);
  const card = within(screen.getByTestId('notable-dates'));
  expect(card.getAllByRole('button').length).toBeGreaterThanOrEqual(NOTABLES.length);
});

it('names the three Saturn transits, each as a tappable term', async () => {
  await show(<SaturnCycles cycles={SATURN} />);
  const card = within(screen.getByTestId('saturn-cycles'));
  for (const label of [copy.futureSadeSati, copy.futureAshtamaShani, copy.futureKantakaShani]) {
    expect(card.getByText(label)).toBeTruthy();
  }
  expect(card.getAllByRole('button').length).toBeGreaterThanOrEqual(3);
});

it('says which sign Saturn is in now', async () => {
  await show(<SaturnCycles cycles={SATURN} />);
  expect(within(screen.getByTestId('saturn-cycles')).getByText(/Pisces/)).toBeTruthy();
});

it('dates a transit that is not running from when it next comes', async () => {
  await show(<SaturnCycles cycles={SATURN} />);
  const card = within(screen.getByTestId('saturn-cycles'));
  // Sade Sati is not active in this chart; its next cycle opens in 2029.
  expect(card.getByText(/8 August 2029/)).toBeTruthy();
});

it('says a transit is running when it is', async () => {
  const active = {
    ...SATURN,
    sade_sati: { ...SATURN.sade_sati, is_active: true, current_phase: 'PEAK' },
  } as unknown as typeof SATURN;
  await show(<SaturnCycles cycles={active} />);
  const card = within(screen.getByTestId('saturn-cycles'));
  expect(card.getByText(copy.futureSaturnActive)).toBeTruthy();
  expect(card.getByText(/peak phase/)).toBeTruthy();
});

it('says nothing about illness, death or a court', async () => {
  await show(
    <>
      {timeline()}
      <NotableDates entries={NOTABLES} />
      <SaturnCycles cycles={SATURN} />
    </>,
  );
  const forbidden =
    /\b(illness|ill|disease|death|die|dying|lifespan|divorce|infertil|court|lawsuit|legal|medical|doctor|surgery)\b/i;
  expect(JSON.stringify(screen.toJSON())).not.toMatch(forbidden);
});
