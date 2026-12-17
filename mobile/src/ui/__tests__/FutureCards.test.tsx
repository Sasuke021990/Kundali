import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import dashaFixture from '../../api/__fixtures__/dasha.json';
import forecastFixture from '../../api/__fixtures__/forecast.json';
import type { DashaResult, ForecastResult } from '../../api/client';
import { copy } from '../../copy';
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
  async function chapters(today = TODAY) {
    await show(<LifeChapters mahadashas={DASHA.mahadashas} birthDate="1990-04-02" today={today} />);
  }
  const now = () => within(screen.getByTestId('chapter-now'));

  it('keeps what a chapter is behind its word, not on the card', async () => {
    await chapters();
    expect(screen.getByRole('header', { name: copy.futureChaptersName })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mahadasha' })).toBeTruthy();
  });

  it('says the period and the sub-period running now in two statements', async () => {
    await chapters();
    expect(
      now().getByText(
        'Now: Shani’s period, until 7 April 2034, with Chandra’s sub-period inside it until 10 October 2027.',
      ),
    ).toBeTruthy();
    expect(
      now().getByText(
        'Tradition links Shani’s period with hard work, patience and responsibility, and Chandra’s sub-period with home, feelings and care for others.',
      ),
    ).toBeTruthy();
  });

  it('does not name a planet twice when the sub-period is the period’s own', async () => {
    // Every chapter opens with its own planet's sub-period: Shani within Shani
    // ran from 8 April 2015 to 10 April 2018.
    await chapters('2016-01-01');
    expect(
      now().getByText('Now: Shani’s period, until 7 April 2034, starting with its own sub-period until 10 April 2018.'),
    ).toBeTruthy();
    expect(now().getByText('Tradition links Shani’s period with hard work, patience and responsibility.')).toBeTruthy();
  });

  it('names the next chapter in one line', async () => {
    await chapters();
    expect(screen.getByText('Next: Budha’s period, from 7 April 2034.')).toBeTruthy();
    expect(screen.queryByText(/Ketu/)).toBeNull();
    expect(screen.queryByText(/Mangala/)).toBeNull();
  });

  it('shows no ages and no years left', async () => {
    await chapters();
    await fireEvent.press(screen.getByRole('button', { name: copy.futureAllChapters }));
    expect(screen.queryByText(/\bage\b/i)).toBeNull();
    expect(screen.queryByText(/to go\b/)).toBeNull();
  });

  it('opens the whole cycle on request, from birth, with the finished ones marked', async () => {
    await chapters();
    await fireEvent.press(screen.getByRole('button', { name: copy.futureAllChapters }));
    const all = within(screen.getByTestId('all-chapters'));
    expect(all.getAllByTestId(/^chapter-row-/)).toHaveLength(9);
    const rahu = within(all.getByTestId('chapter-row-Rahu'));
    expect(rahu.getByText('2 April 1990 to 8 April 1999')).toBeTruthy();
    expect(rahu.getByText(copy.futureChapterFinished)).toBeTruthy();
    expect(within(all.getByTestId('chapter-row-Saturn')).getByText(copy.futureRunningNow)).toBeTruthy();
    expect(screen.getByRole('button', { name: copy.futureFewerChapters })).toBeTruthy();
  });

  it('says nothing about "your" life', async () => {
    await chapters();
    expect(screen.queryByText(/\byour\b/i)).toBeNull();
  });
});

describe('Shani', () => {
  it('says where Shani is and how it moves, then Sade Sati first', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    expect(screen.getByRole('header', { name: copy.futureShaniName })).toBeTruthy();
    expect(screen.getByText('Shani is now in Meena.')).toBeTruthy();
    expect(screen.getByText(copy.futureShaniPace)).toBeTruthy();
    const rows = screen.getAllByTestId(/^cycle-/).map((node) => node.props.testID);
    expect(rows).toEqual(['cycle-sadeSati', 'cycle-ashtamaShani', 'cycle-kantakaShani']);
  });

  it('explains Sade Sati: what it is, what tradition reads in it, and this chart’s signs and last one', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    const sade = row('cycle-sadeSati');
    expect(sade.getByRole('button', { name: copy.futureSadeSati })).toBeTruthy();
    expect(sade.getByText('Not now. The next one starts on 8 August 2029.')).toBeTruthy();
    expect(sade.getByText(copy.futureSadeSatiWhat)).toBeTruthy();
    expect(sade.getByText(copy.futureSadeSatiTradition)).toBeTruthy();
    expect(sade.getByText('For this chart, Shani passes Vrishabha, then Mithuna, then Karka.')).toBeTruthy();
    expect(sade.getByText('The last one ran from 7 June 2000 to 16 July 2007.')).toBeTruthy();
  });

  it('explains Ashtama Shani and names its sign for this chart', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    const ashtama = row('cycle-ashtamaShani');
    expect(ashtama.getByText('Not now. The next one starts on 6 March 2049.')).toBeTruthy();
    expect(ashtama.getByText(copy.futureAshtamaWhat)).toBeTruthy();
    expect(ashtama.getByText(copy.futureAshtamaTradition)).toBeTruthy();
    expect(ashtama.getByText('For this chart, that sign is Makara.')).toBeTruthy();
  });

  it('explains Kantaka Shani as the engine counts it: the fourth from Chandra or from the rising sign', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    const kantaka = row('cycle-kantakaShani');
    expect(kantaka.getByText(copy.futureKantakaWhat)).toBeTruthy();
    expect(kantaka.getByText(copy.futureKantakaTradition)).toBeTruthy();
    expect(
      kantaka.getByText('For this chart, that is Kanya from the Chandra sign, or Mithuna from the rising sign.'),
    ).toBeTruthy();
  });

  it('says a cycle is running, with its phase, and no "last one" while it runs', async () => {
    const cycles = {
      ...CYCLES,
      sade_sati: { ...CYCLES.sade_sati, is_active: true, current_phase: 'RISING' },
    } as typeof CYCLES;
    await show(<ShaniCard cycles={cycles} />);
    expect(row('cycle-sadeSati').getByText('Running now, in its rising phase.')).toBeTruthy();
    expect(row('cycle-sadeSati').queryByText(/^The last one ran/)).toBeNull();
  });
});
