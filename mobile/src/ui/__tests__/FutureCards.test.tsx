import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import dashaFixture from '../../api/__fixtures__/dasha.json';
import forecastFixture from '../../api/__fixtures__/forecast.json';
import type { DashaResult, ForecastResult } from '../../api/client';
import { copy } from '../../copy';
import { PERIOD_NOTE } from '../../copy/future';
import { readForecastDays } from '../../domain/futureDay';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { FutureSummary } from '../FutureSummary';
import { LifeChapters } from '../LifeChapters';
import { ShaniCard } from '../ShaniCard';

const DASHA = dashaFixture.body.result as unknown as DashaResult;
const FORECAST = forecastFixture.body.result as unknown as ForecastResult;
const DAYS = readForecastDays(FORECAST);
const CYCLES = FORECAST.saturn_cycles;
const TODAY = '2026-12-10';

async function show(node: React.ReactElement) {
  await render(<ThemeProvider>{node}</ThemeProvider>);
}

const row = (id: string) => within(screen.getByTestId(id));

describe('Summary', () => {
  it('gives each fact a labelled line of its own', async () => {
    await show(
      <FutureSummary mahadashas={DASHA.mahadashas} today={TODAY} days={DAYS} cycles={CYCLES} />,
    );
    expect(screen.getByRole('header', { name: copy.futureSummaryName })).toBeTruthy();
    expect(row('summary-period').getByText(copy.futureSummaryPeriod)).toBeTruthy();
    expect(row('summary-period').getByText('Shani, until 7 April 2034')).toBeTruthy();
    expect(row('summary-sub').getByText('Chandra, until 10 October 2027')).toBeTruthy();
    // From the 10th to the 20th: eleven days, the 13th and 14th on Chandra's eighth.
    expect(row('summary-days').getByText('Next 11 days:')).toBeTruthy();
    expect(row('summary-days').getByText('No good days, 2 not for deciding')).toBeTruthy();
    expect(row('summary-good').getByText('None before 20 December 2026')).toBeTruthy();
    expect(row('summary-sade-sati').getByText('not now. The next one starts on 8 August 2029.')).toBeTruthy();
  });

  it('counts good days and names the first', async () => {
    const days = DAYS.map((day) => (day.date === '2026-12-15' ? { ...day, band: 'good' as const } : day));
    await show(<FutureSummary mahadashas={DASHA.mahadashas} today={TODAY} days={days} cycles={CYCLES} />);
    expect(row('summary-days').getByText('1 good day, 2 not for deciding')).toBeTruthy();
    expect(row('summary-good').getByText('Tuesday, 15 December 2026')).toBeTruthy();
  });

  it('says Sade Sati is running, and its phase, when it is', async () => {
    const cycles = {
      ...CYCLES,
      sade_sati: { ...CYCLES.sade_sati, is_active: true, current_phase: 'PEAK' },
    } as typeof CYCLES;
    await show(<FutureSummary mahadashas={DASHA.mahadashas} today={TODAY} days={DAYS} cycles={cycles} />);
    expect(row('summary-sade-sati').getByText('running now, in its peak phase.')).toBeTruthy();
  });

  it('leaves out the lines it has nothing for', async () => {
    await show(<FutureSummary mahadashas={null} today={TODAY} days={null} cycles={null} />);
    for (const id of ['summary-period', 'summary-days', 'summary-sade-sati']) {
      expect(screen.queryByTestId(id)).toBeNull();
    }
  });
});

describe('Life chapters', () => {
  async function chapters() {
    await show(<LifeChapters mahadashas={DASHA.mahadashas} birthDate="1990-04-02" today={TODAY} />);
  }

  it('shows the period running now and its sub-period, without a tap', async () => {
    await chapters();
    expect(screen.getByRole('header', { name: copy.futureChaptersName })).toBeTruthy();
    expect(screen.getByText('Now: Shani’s period, until 7 April 2034.')).toBeTruthy();
    expect(screen.getByText(PERIOD_NOTE.Saturn)).toBeTruthy();
    expect(screen.getByText('Within it: Chandra’s sub-period, until 10 October 2027.')).toBeTruthy();
  });

  it('names the next two chapters with a line of tradition each, and no more', async () => {
    await chapters();
    expect(screen.getByText('Next: Budha’s period, 7 April 2034 to 7 April 2051.')).toBeTruthy();
    expect(screen.getByText(PERIOD_NOTE.Mercury)).toBeTruthy();
    expect(screen.getByText('Then: Ketu’s period, 7 April 2051 to 7 April 2058.')).toBeTruthy();
    expect(screen.queryByText(/Shukra/)).toBeNull();
    expect(screen.queryByText(/Rahu/)).toBeNull();
  });

  it('opens the whole cycle on request, with the finished ones marked', async () => {
    await chapters();
    await fireEvent.press(screen.getByRole('button', { name: copy.futureAllChapters }));
    const all = within(screen.getByTestId('all-chapters'));
    expect(all.getAllByTestId(/^chapter-/)).toHaveLength(9);
    expect(within(all.getByTestId('chapter-Rahu')).getByText(copy.futureChapterFinished)).toBeTruthy();
    expect(within(all.getByTestId('chapter-Saturn')).getByText(copy.futureRunningNow)).toBeTruthy();
    expect(screen.getByRole('button', { name: copy.futureFewerChapters })).toBeTruthy();
  });

  it('says nothing about "your" life', async () => {
    await chapters();
    expect(screen.queryByText(/\byour\b/i)).toBeNull();
  });
});

describe('Shani', () => {
  it('says where Shani is, then Sade Sati first, each with its next date and what it is', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    expect(screen.getByRole('header', { name: copy.futureShaniName })).toBeTruthy();
    expect(screen.getByText('Shani is now in Pisces.')).toBeTruthy();

    const rows = screen.getAllByTestId(/^cycle-/).map((node) => node.props.testID);
    expect(rows).toEqual(['cycle-sadeSati', 'cycle-ashtamaShani', 'cycle-kantakaShani']);

    const sade = row('cycle-sadeSati');
    expect(sade.getByRole('button', { name: copy.futureSadeSati })).toBeTruthy();
    expect(sade.getByText('Not now. The next one starts on 8 August 2029.')).toBeTruthy();
    expect(sade.getByText(copy.futureSadeSatiMeans)).toBeTruthy();
    expect(row('cycle-ashtamaShani').getByText(copy.futureAshtamaMeans)).toBeTruthy();
    expect(row('cycle-kantakaShani').getByText(copy.futureKantakaMeans)).toBeTruthy();
  });

  it('keeps nothing behind a tap', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    expect(screen.queryByText(copy.whyThis)).toBeNull();
  });

  it('says a cycle is running, with its phase', async () => {
    const cycles = {
      ...CYCLES,
      sade_sati: { ...CYCLES.sade_sati, is_active: true, current_phase: 'RISING' },
    } as typeof CYCLES;
    await show(<ShaniCard cycles={cycles} />);
    expect(row('cycle-sadeSati').getByText('Running now, in its rising phase.')).toBeTruthy();
  });
});
