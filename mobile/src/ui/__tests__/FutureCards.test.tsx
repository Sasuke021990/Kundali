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
  async function chapters() {
    await show(<LifeChapters mahadashas={DASHA.mahadashas} birthDate="1990-04-02" today={TODAY} />);
  }
  const now = () => within(screen.getByTestId('chapter-now'));

  it('says what a chapter is before anything else', async () => {
    await chapters();
    expect(screen.getByRole('header', { name: copy.futureChaptersName })).toBeTruthy();
    expect(screen.getByText(copy.futureChaptersIntro)).toBeTruthy();
  });

  it('shows the chapter running now with its dates, the ages it covers, and how much is left', async () => {
    await chapters();
    expect(now().getByText(copy.futureNowLabel)).toBeTruthy();
    expect(now().getByText('Shani’s period')).toBeTruthy();
    expect(now().getByText('8 April 2015 to 7 April 2034')).toBeTruthy();
    expect(now().getByText('Age 25 to 44. 19 years in all: about 12 done, 7 to go.')).toBeTruthy();
    expect(now().getByText('Tradition links Shani’s period with hard work, patience and responsibility.')).toBeTruthy();
  });

  it('shows the sub-period running inside it, and the one after', async () => {
    await chapters();
    const within_ = within(screen.getByTestId('chapter-within'));
    expect(within_.getByText(copy.futureWithinLabel)).toBeTruthy();
    expect(within_.getByText('Chandra’s sub-period, until 10 October 2027.')).toBeTruthy();
    expect(
      within_.getByText('Tradition links Chandra’s sub-period with home, feelings and care for others.'),
    ).toBeTruthy();
    expect(within_.getByText('After that: Mangala’s sub-period, until 18 November 2028.')).toBeTruthy();
  });

  it('names the next two chapters with their ages and length, and no more', async () => {
    await chapters();
    const next = within(screen.getByTestId('chapter-next'));
    expect(next.getByText(copy.futureComingLabel)).toBeTruthy();
    expect(next.getByText('Budha’s period')).toBeTruthy();
    expect(next.getByText('7 April 2034 to 7 April 2051')).toBeTruthy();
    expect(next.getByText('Age 44 to 61. 17 years in all.')).toBeTruthy();
    expect(next.getByText('Tradition links Budha’s period with learning, trade and communication.')).toBeTruthy();
    expect(next.getByText('Ketu’s period')).toBeTruthy();
    expect(next.getByText('Age 61 to 68. 7 years in all.')).toBeTruthy();
    expect(screen.queryByText(/Shukra/)).toBeNull();
  });

  it('opens the whole cycle on request, from birth, with the finished ones marked', async () => {
    await chapters();
    await fireEvent.press(screen.getByRole('button', { name: copy.futureAllChapters }));
    const all = within(screen.getByTestId('all-chapters'));
    expect(all.getAllByTestId(/^chapter-row-/)).toHaveLength(9);
    const rahu = within(all.getByTestId('chapter-row-Rahu'));
    expect(rahu.getByText('From birth to age 9.')).toBeTruthy();
    expect(rahu.getByText(copy.futureChapterFinished)).toBeTruthy();
    expect(within(all.getByTestId('chapter-row-Saturn')).getByText(copy.futureRunningNow)).toBeTruthy();
    expect(screen.getByRole('button', { name: copy.futureFewerChapters })).toBeTruthy();
  });

  it('counts a chapter close to its end as less than a year to go', async () => {
    await show(<LifeChapters mahadashas={DASHA.mahadashas} birthDate="1990-04-02" today="2034-01-01" />);
    expect(now().getByText('Age 25 to 44. 19 years in all, with less than a year to go.')).toBeTruthy();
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
