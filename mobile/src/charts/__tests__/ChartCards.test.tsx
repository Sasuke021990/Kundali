import { render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import timingFixture from '../../api/__fixtures__/timing.json';
import type { NatalChartResult, TimingResult } from '../../api/client';
import { copy } from '../../copy';
import { CHANDRA_NOTE, RISING_NOTE, STAR_NOTE } from '../../copy/birth';
import { CHART } from '../../domain/__tests__/fakeApi';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { tiles } from '../../theme/tokens';
import { AtBirth } from '../AtBirth';
import { RightNow } from '../RightNow';
import { Strengths } from '../Strengths';

// Asha: Meena (Pisces) rising, Chandra in Mithuna (Gemini) in Ardra. Her houses' points run
// 28 35 22 27 22 31 25 27 32 29 35 24 from the first house to the twelfth.
const TIMING = timingFixture.body.result as unknown as TimingResult;

async function show(node: React.ReactElement) {
  await render(<ThemeProvider>{node}</ThemeProvider>);
}

function withPoints(patch: Record<string, number>): NatalChartResult {
  const ashtakavarga = CHART.ashtakavarga!;
  return {
    ...CHART,
    ashtakavarga: {
      ...ashtakavarga,
      sarvashtakavarga: { ...ashtakavarga.sarvashtakavarga, ...patch },
    },
  } as NatalChartResult;
}

describe('At birth', () => {
  it('names the card, and gives each fact its value and a line of tradition', async () => {
    await show(<AtBirth chart={CHART} />);
    expect(screen.getByRole('header', { name: copy.chartBirthName })).toBeTruthy();

    const rising = within(screen.getByTestId('birth-rising'));
    expect(rising.getByText(copy.chartRisingSign)).toBeTruthy();
    expect(rising.getByText('Meena')).toBeTruthy();
    expect(rising.getByText(RISING_NOTE.Pisces)).toBeTruthy();
    expect(rising.getByRole('button', { name: 'Lagna' })).toBeTruthy();

    const moon = within(screen.getByTestId('birth-chandra'));
    expect(moon.getByText('Mithuna')).toBeTruthy();
    expect(moon.getByText(CHANDRA_NOTE.Gemini)).toBeTruthy();
    expect(moon.getByRole('button', { name: 'Rashi' })).toBeTruthy();

    const star = within(screen.getByTestId('birth-star'));
    expect(star.getByText('Ardra')).toBeTruthy();
    expect(star.getByText(STAR_NOTE.Ardra)).toBeTruthy();
    expect(star.getByRole('button', { name: 'Nakshatra' })).toBeTruthy();
  });

  it('leaves out the degree, the pada and the ruler', async () => {
    await show(<AtBirth chart={CHART} />);
    expect(screen.queryByText(/19\.54|°/)).toBeNull();
    expect(screen.queryByText(/pada/i)).toBeNull();
    expect(screen.queryByText(/Ruled by/)).toBeNull();
  });

  it('shows a star it has no sentence for, without pretending to have one', async () => {
    const chart = {
      ...CHART,
      planets: { ...CHART.planets, Moon: { ...CHART.planets.Moon, nakshatra: 'Not A Star' } },
    } as unknown as NatalChartResult;
    await show(<AtBirth chart={chart} />);
    const star = within(screen.getByTestId('birth-star'));
    expect(star.getByText('Not A Star')).toBeTruthy();
    expect(star.queryByText(/^Tradition/)).toBeNull();
  });
});

describe('Strengths', () => {
  const most = () => within(screen.getByTestId('strengths-most'));
  const least = () => within(screen.getByTestId('strengths-least'));

  it('names the two parts of life with the most points and the two with the fewest', async () => {
    await show(<Strengths chart={CHART} />);
    expect(screen.getByRole('header', { name: copy.chartStrengthsName })).toBeTruthy();
    expect(screen.getByText(copy.chartStrengthsIntro)).toBeTruthy();

    expect(most().getByText(copy.chartStrengthsMost)).toBeTruthy();
    expect(most().getAllByTestId(/^strength-/).map((row) => row.props.testID)).toEqual([
      'strength-2',
      'strength-11',
    ]);
    expect(most().getByText('Earnings and what you keep')).toBeTruthy();
    expect(most().getByText('(second house)')).toBeTruthy();
    expect(most().getByText('Gains and allies')).toBeTruthy();

    expect(least().getByText(copy.chartStrengthsLeast)).toBeTruthy();
    expect(least().getAllByTestId(/^strength-/).map((row) => row.props.testID)).toEqual([
      'strength-3',
      'strength-5',
    ]);
    expect(least().getByText('Skill and effort')).toBeTruthy();
    expect(least().getByText('Learning and creativity')).toBeTruthy();
    expect(least().getByText('(fifth house)')).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Ashtakavarga' })).toBeTruthy();
  });

  it('shows no points and no sign names', async () => {
    await show(<Strengths chart={CHART} />);
    expect(screen.queryByText(/\b35\b|\b22\b/)).toBeNull();
    expect(screen.queryByText(/Aries|Capricorn|Taurus|Cancer|Mesha|Makara|Vrishabha|Karka/)).toBeNull();
  });

  it('settles a tie at the edge by the lower house', async () => {
    // Taurus, the third house, joins Aries and Capricorn at 35.
    await show(<Strengths chart={withPoints({ Taurus: 35 })} />);
    expect(most().getAllByTestId(/^strength-/).map((row) => row.props.testID)).toEqual([
      'strength-2',
      'strength-3',
    ]);
    expect(least().getAllByTestId(/^strength-/).map((row) => row.props.testID)).toEqual([
      'strength-5',
      'strength-12',
    ]);
  });

  it('draws nothing for a chart with no points', async () => {
    await show(<Strengths chart={{ ...CHART, ashtakavarga: null } as unknown as NatalChartResult} />);
    expect(screen.queryByText(copy.chartStrengthsName)).toBeNull();
  });
});

describe('Right now', () => {
  it('says where each slow planet is passing, in parts of life', async () => {
    await show(<RightNow timing={TIMING} />);
    expect(screen.getByRole('header', { name: copy.chartRightNowName })).toBeTruthy();
    expect(screen.getByText('As of 7 December 2026.')).toBeTruthy();
    const lines = screen
      .getAllByTestId(/^now-/)
      .map((row) => within(row).getByText(/ is passing through /).props.children);
    expect(lines).toEqual([
      'Guru is passing through the sixth house: daily work and obstacles.',
      'Shani is passing through the first house: the self.',
      'Rahu is passing through the eleventh house: gains and allies.',
      'Ketu is passing through the fifth house: learning and creativity.',
    ]);
    expect(screen.getByText(copy.chartRightNowFuture)).toBeTruthy();
  });

  it('says when it will appear, before Today has worked out the day', async () => {
    await show(<RightNow timing={null} />);
    expect(screen.getByRole('header', { name: copy.chartRightNowName })).toBeTruthy();
    expect(screen.getByText(copy.chartNowNone)).toBeTruthy();
    expect(screen.queryAllByTestId(/^now-/)).toHaveLength(0);
  });
});

describe('the pastel chart cards', () => {
  const tone = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style).backgroundColor;
  const hidden = { includeHiddenElements: true };

  it('sets each fact at birth on a lavender row, led by its icon', async () => {
    await show(<AtBirth chart={CHART} />);
    for (const id of ['birth-rising', 'birth-chandra', 'birth-star']) {
      expect(tone(id)).toBe(tiles.lavender.fill);
      expect(screen.getByTestId(`${id}-icon`, hidden)).toBeTruthy();
    }
  });

  it('sets most support on mint and least support on peach', async () => {
    await show(<Strengths chart={CHART} />);
    expect(tone('strengths-most')).toBe(tiles.mint.fill);
    expect(tone('strengths-least')).toBe(tiles.peach.fill);
  });

  it('leads each slow planet with its picture', async () => {
    await show(<RightNow timing={TIMING} />);
    const row = within(screen.getByTestId('now-Saturn'));
    expect(row.getByTestId('illustration-planet-shani', hidden)).toBeTruthy();
    expect(within(screen.getByTestId('now-Jupiter')).getByTestId('illustration-planet-guru', hidden)).toBeTruthy();
  });
});
