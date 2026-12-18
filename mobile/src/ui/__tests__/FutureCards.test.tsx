import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import dashaFixture from '../../api/__fixtures__/dasha.json';
import forecastFixture from '../../api/__fixtures__/forecast.json';
import type { DashaResult, ForecastResult } from '../../api/client';
import { copy } from '../../copy';
import { readForecastDays } from '../../domain/futureDay';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { tiles } from '../../theme/tokens';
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

describe('At a glance', () => {
  const tone = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style).backgroundColor;

  it('gives each fact a tile of its own, in its own colour', async () => {
    await show(<FutureSummary today={TODAY} days={DAYS} cycles={CYCLES} />);
    expect(screen.getByRole('header', { name: copy.futureSummaryName })).toBeTruthy();
    expect(copy.futureSummaryName).toBe('At a glance');
    // From the 10th to the 20th: eleven days, the 13th and 14th on Chandra's eighth.
    expect(row('summary-days').getByText(copy.futureGlanceGood)).toBeTruthy();
    expect(row('summary-days').getByText('0 of 11')).toBeTruthy();
    expect(row('summary-days').getByText('2 not for deciding')).toBeTruthy();
    expect(row('summary-good').getByText(copy.futureGlanceNextGood)).toBeTruthy();
    expect(row('summary-good').getByText('None before Sun 20 Dec')).toBeTruthy();
    expect(row('summary-sade-sati').getByText(copy.futureGlanceSadeSati)).toBeTruthy();
    expect(row('summary-sade-sati').getByText('From August 2029')).toBeTruthy();
    expect(tone('summary-days')).toBe(tiles.mint.fill);
    expect(tone('summary-good')).toBe(tiles.sky.fill);
    expect(tone('summary-sade-sati')).toBe(tiles.butter.fill);
  });

  it('leaves the period to the chapters card', async () => {
    await show(<FutureSummary today={TODAY} days={DAYS} cycles={CYCLES} />);
    expect(screen.queryByTestId('summary-period')).toBeNull();
    expect(screen.queryByTestId('summary-sub')).toBeNull();
  });

  it('counts good days and names the first', async () => {
    const days = DAYS.map((day) => (day.date === '2026-12-15' ? { ...day, band: 'good' as const } : day));
    await show(<FutureSummary today={TODAY} days={days} cycles={CYCLES} />);
    expect(row('summary-days').getByText('1 of 11')).toBeTruthy();
    expect(row('summary-good').getByText('Tue 15 Dec')).toBeTruthy();
  });

  it('says Sade Sati is running, and its phase, when it is', async () => {
    const cycles = {
      ...CYCLES,
      sade_sati: { ...CYCLES.sade_sati, is_active: true, current_phase: 'PEAK' },
    } as typeof CYCLES;
    await show(<FutureSummary today={TODAY} days={DAYS} cycles={cycles} />);
    expect(row('summary-sade-sati').getByText('Now, peak phase')).toBeTruthy();
  });

  it('leaves out the tiles it has nothing for', async () => {
    await show(<FutureSummary today={TODAY} days={null} cycles={null} />);
    for (const id of ['summary-days', 'summary-good', 'summary-sade-sati']) {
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
        'Tradition sees it as a time of hard work and patience, with home and family in focus.',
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
    expect(now().getByText('Tradition sees it as a time of hard work and patience.')).toBeTruthy();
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
  it('says where Shani is, then the three passes with Sade Sati first', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    expect(screen.getByRole('header', { name: copy.futureShaniName })).toBeTruthy();
    expect(screen.getByText('Shani is now in Meena.')).toBeTruthy();
    const rows = screen.getAllByTestId(/^cycle-/).map((node) => node.props.testID);
    expect(rows).toEqual(['cycle-sadeSati', 'cycle-ashtamaShani', 'cycle-kantakaShani']);
  });

  it('gives each pass two statements: when it is, and what tradition sees in it', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    const sade = row('cycle-sadeSati');
    expect(sade.getByRole('button', { name: copy.futureSadeSati })).toBeTruthy();
    expect(sade.getByText('Not now. The next one starts on 8 August 2029.')).toBeTruthy();
    expect(sade.getByText(copy.futureSadeSatiShort)).toBeTruthy();

    const ashtama = row('cycle-ashtamaShani');
    expect(ashtama.getByText('Not now. The next one starts on 6 March 2049.')).toBeTruthy();
    expect(ashtama.getByText(copy.futureAshtamaShort)).toBeTruthy();

    const kantaka = row('cycle-kantakaShani');
    expect(kantaka.getByText('Not now. The next one starts on 31 May 2032.')).toBeTruthy();
    expect(kantaka.getByText(copy.futureKantakaShort)).toBeTruthy();
  });

  it('leaves the long explanation, the signs and the last one off the card', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    expect(screen.queryByText(/seven and a half”/)).toBeNull();
    expect(screen.queryByText(/Vrishabha|Makara|Kanya/)).toBeNull();
    expect(screen.queryByText(/The last one ran/)).toBeNull();
    expect(screen.queryByText(/30 years/)).toBeNull();
  });

  it('explains what Sade Sati is when its word is tapped', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    await fireEvent.press(row('cycle-sadeSati').getByRole('button', { name: copy.futureSadeSati }));
    expect(screen.getByText(/^Sade Sati means “seven and a half”/)).toBeTruthy();
  });

  it('says a pass is running, with its phase', async () => {
    const cycles = {
      ...CYCLES,
      sade_sati: { ...CYCLES.sade_sati, is_active: true, current_phase: 'RISING' },
    } as typeof CYCLES;
    await show(<ShaniCard cycles={cycles} />);
    expect(row('cycle-sadeSati').getByText('Running now, in its rising phase.')).toBeTruthy();
  });
});

describe('the pastel cards', () => {
  it('leads the chapters with the night sky and the planet of the period, on lavender', async () => {
    await show(<LifeChapters mahadashas={DASHA.mahadashas} birthDate="1990-04-02" today={TODAY} />);
    const card = screen.getByTestId('life-chapters');
    expect(StyleSheet.flatten(card.props.style).backgroundColor).toBe(tiles.lavender.fill);
    const hidden = { includeHiddenElements: true };
    expect(within(card).getByTestId('illustration-future', hidden)).toBeTruthy();
    expect(within(card).getByTestId('illustration-planet-shani', hidden)).toBeTruthy();
  });

  it('puts All chapters beside the section name', async () => {
    await show(<LifeChapters mahadashas={DASHA.mahadashas} birthDate="1990-04-02" today={TODAY} />);
    const top = within(screen.getByTestId('life-chapters-top'));
    expect(top.getByRole('header', { name: copy.futureChaptersName })).toBeTruthy();
    expect(top.getByRole('button', { name: copy.futureAllChapters })).toBeTruthy();
  });

  it('sets Shani on butter, led by its picture, with a white row for each pass', async () => {
    await show(<ShaniCard cycles={CYCLES} />);
    const card = screen.getByTestId('shani-card');
    expect(StyleSheet.flatten(card.props.style).backgroundColor).toBe(tiles.butter.fill);
    expect(
      within(card).getByTestId('illustration-planet-shani', { includeHiddenElements: true }),
    ).toBeTruthy();
    for (const term of ['sadeSati', 'ashtamaShani', 'kantakaShani']) {
      expect(StyleSheet.flatten(screen.getByTestId(`cycle-${term}`).props.style).backgroundColor).toBe(
        '#FFFFFF',
      );
    }
  });
});

it('keeps the period’s planet inside the night sky, clear of the heading', async () => {
  await show(<LifeChapters mahadashas={DASHA.mahadashas} birthDate="1990-04-02" today={TODAY} />);
  const planet = StyleSheet.flatten(
    screen.getByTestId('illustration-planet-shani', { includeHiddenElements: true }).props.style,
  );
  expect(planet.position).toBe('absolute');
  expect(planet.bottom).toBeGreaterThanOrEqual(0);
  expect(planet.right).toBeGreaterThanOrEqual(0);
});
