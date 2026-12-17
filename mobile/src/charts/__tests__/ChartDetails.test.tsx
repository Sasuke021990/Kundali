import { render, screen, within } from '@testing-library/react-native';
import React from 'react';

import timingFixture from '../../api/__fixtures__/timing.json';
import type { NatalChartResult, TimingResult } from '../../api/client';
import { copy, fill } from '../../copy';
import { CHART } from '../../domain/__tests__/fakeApi';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { HowWorkedOut } from '../HowWorkedOut';
import { KeyFacts } from '../KeyFacts';
import { NavamshaDetails } from '../NavamshaDetails';
import { PlanetsNow } from '../PlanetsNow';
import { PlanetTable } from '../PlanetTable';

// Asha's chart: Pisces rising at 19.54° in Revati, Chandra in Gemini in Ardra.
const TIMING = timingFixture.body.result as unknown as TimingResult;

async function show(node: React.ReactElement) {
  await render(<ThemeProvider>{node}</ThemeProvider>);
}

function withPlanet(name: keyof NatalChartResult['planets'], patch: object): NatalChartResult {
  return { ...CHART, planets: { ...CHART.planets, [name]: { ...CHART.planets[name], ...patch } } };
}

describe('key facts', () => {
  it('names the rising sign, where it falls, and its ruler', async () => {
    await show(<KeyFacts chart={CHART} />);
    const rising = within(screen.getByTestId('fact-rising'));
    expect(rising.getByText(copy.chartRisingSign)).toBeTruthy();
    expect(rising.getByText('Pisces 19.54°')).toBeTruthy();
    expect(rising.getByText('Revati, pada 1. Ruled by Guru.')).toBeTruthy();
    expect(rising.getByText(copy.chartRisingMeans)).toBeTruthy();
    expect(rising.getByRole('button', { name: 'Lagna' })).toBeTruthy();
  });

  it('names the Chandra sign and the birth star', async () => {
    await show(<KeyFacts chart={CHART} />);
    const moon = within(screen.getByTestId('fact-moon'));
    expect(moon.getByText('Gemini')).toBeTruthy();
    expect(moon.getByRole('button', { name: 'Rashi' })).toBeTruthy();
    const star = within(screen.getByTestId('fact-star'));
    expect(star.getByText('Ardra, pada 2')).toBeTruthy();
    expect(star.getByText(copy.chartBirthStarMeans)).toBeTruthy();
    expect(star.getByRole('button', { name: 'Nakshatra' })).toBeTruthy();
  });
});

describe('planet rows', () => {
  it('says how strong each planet is, in words, with the term beside it', async () => {
    await show(<PlanetTable chart={CHART} />);
    const mangala = within(screen.getByTestId('planet-Mars'));
    expect(mangala.getByText(copy.chartDignityExalted)).toBeTruthy();
    expect(mangala.getByRole('button', { name: 'Exalted' })).toBeTruthy();
    const shani = within(screen.getByTestId('planet-Saturn'));
    expect(shani.getByText(copy.chartDignityOwn)).toBeTruthy();
    expect(shani.getByRole('button', { name: 'Own sign' })).toBeTruthy();
    expect(within(screen.getByTestId('planet-Sun')).getByText(copy.chartDignityNeutral)).toBeTruthy();
  });

  it('says which houses each planet rules and looks at', async () => {
    await show(<PlanetTable chart={CHART} />);
    const mangala = within(screen.getByTestId('planet-Mars'));
    expect(mangala.getByText('Rules houses 2 and 9. Looks at houses 2, 5 and 6.')).toBeTruthy();
    const surya = within(screen.getByTestId('planet-Sun'));
    expect(surya.getByText('Rules house 6. Looks at house 7.')).toBeTruthy();
    const rahu = within(screen.getByTestId('planet-Rahu'));
    expect(rahu.getByText('Rules no house. Looks at houses 3, 5 and 7.')).toBeTruthy();
  });

  it('puts sign, degree and house on one line, in words', async () => {
    await show(<PlanetTable chart={CHART} />);
    expect(within(screen.getByTestId('planet-Sun')).getByText('Pisces 18.31°, house 1')).toBeTruthy();
  });

  it('says once what "looks at" means, with the term to tap', async () => {
    await show(<PlanetTable chart={CHART} />);
    expect(screen.getAllByText(copy.chartLooksMeans)).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Aspect' })).toBeTruthy();
  });

  it('marks a planet at war, and only one at war', async () => {
    await show(<PlanetTable chart={withPlanet('Mars', { is_in_graha_yuddha: true })} />);
    const mangala = within(screen.getByTestId('planet-Mars'));
    expect(mangala.getByText(copy.chartWarMeans)).toBeTruthy();
    expect(mangala.getByRole('button', { name: 'Planetary war' })).toBeTruthy();
    expect(within(screen.getByTestId('planet-Sun')).queryByText(copy.chartWarMeans)).toBeNull();
  });
});

describe('navamsha', () => {
  it('names the navamsha rising sign and which part of the birth sign gives it', async () => {
    await show(<NavamshaDetails chart={CHART} />);
    const rising = within(screen.getByTestId('navamsha-rising'));
    expect(rising.getByText('Navamsha rising sign: Sagittarius.')).toBeTruthy();
    expect(rising.getByText('Part 6 of the nine parts of Pisces.')).toBeTruthy();
  });

  it('lists all nine planets with their navamsha sign, part and strength', async () => {
    await show(<NavamshaDetails chart={CHART} />);
    expect(screen.getAllByTestId(/^navamsha-planet-/)).toHaveLength(9);
    const mangala = within(screen.getByTestId('navamsha-planet-Mars'));
    expect(mangala.getByText('Cancer')).toBeTruthy();
    expect(mangala.getByText('Part 7 of the nine parts of Capricorn.')).toBeTruthy();
    expect(mangala.getByText(copy.chartDignityDebilitated)).toBeTruthy();
  });

  it('says when a planet holds the same sign in both charts', async () => {
    await show(<NavamshaDetails chart={CHART} />);
    const shani = within(screen.getByTestId('navamsha-planet-Saturn'));
    expect(shani.getByText(copy.chartVargottamaMeans)).toBeTruthy();
    expect(shani.getByRole('button', { name: 'Vargottama' })).toBeTruthy();
    const surya = within(screen.getByTestId('navamsha-planet-Sun'));
    expect(surya.queryByText(copy.chartVargottamaMeans)).toBeNull();
  });

  it('says when a planet sits in a pushkara part', async () => {
    const chart = {
      ...CHART,
      navamsha_d9: {
        ...CHART.navamsha_d9,
        planets: {
          ...CHART.navamsha_d9.planets,
          Moon: { ...CHART.navamsha_d9.planets.Moon, is_pushkara_navamsha: true },
        },
      },
    } as NatalChartResult;
    await show(<NavamshaDetails chart={chart} />);
    const chandra = within(screen.getByTestId('navamsha-planet-Moon'));
    expect(chandra.getByText(copy.chartPushkaraMeans)).toBeTruthy();
    expect(chandra.getByRole('button', { name: 'Pushkara' })).toBeTruthy();
  });
});

describe('planets now', () => {
  it('places all nine planets now, from the rising sign and from the Chandra sign', async () => {
    await show(<PlanetsNow timing={TIMING} />);
    expect(screen.getByText(fill(copy.chartNowOn, { date: '7 December 2026' }))).toBeTruthy();
    expect(screen.getAllByTestId(/^now-/)).toHaveLength(9);
    const guru = within(screen.getByTestId('now-Jupiter'));
    expect(guru.getByText('Leo 2.73°')).toBeTruthy();
    expect(guru.getByText('House 6 from the rising sign, house 3 from the Chandra sign.')).toBeTruthy();
    expect(within(screen.getByTestId('now-Saturn')).getByRole('button', { name: 'Retrograde' })).toBeTruthy();
    expect(within(screen.getByTestId('now-Mercury')).getByRole('button', { name: 'Combust' })).toBeTruthy();
  });

  it('says when it will appear, rather than showing nothing, before Today has run', async () => {
    await show(<PlanetsNow timing={null} />);
    expect(screen.getByText(copy.chartNowNone)).toBeTruthy();
    expect(screen.queryAllByTestId(/^now-/)).toHaveLength(0);
  });
});

describe('how the chart was worked out', () => {
  it('names the zodiac correction, the place, and the birth moment in UTC', async () => {
    await show(<HowWorkedOut chart={CHART} />);
    expect(
      screen.getByText('Star-based zodiac, corrected by Lahiri (Chitra Paksha) at 23.72°.'),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ayanamsa' })).toBeTruthy();
    expect(screen.getByText('Birth place: 15.43° N, 75.63° E.')).toBeTruthy();
    expect(screen.getByText('Birth moment in universal time (UTC): 01:00 on 2 April 1990.')).toBeTruthy();
    expect(screen.getByText(copy.chartHowSeaLevel)).toBeTruthy();
  });

  it('gives the height when it was known, and the hemisphere when it is south or west', async () => {
    const chart = {
      ...CHART,
      metadata: {
        ...CHART.metadata,
        elevation_assumed: false,
        coordinates: { latitude: -33.8688, longitude: -70.6693, elevation_m: 570 },
      },
    } as NatalChartResult;
    await show(<HowWorkedOut chart={chart} />);
    expect(screen.getByText('Birth place: 33.87° S, 70.67° W.')).toBeTruthy();
    expect(screen.getByText('Height above sea level: 570 m.')).toBeTruthy();
    expect(screen.queryByText(copy.chartHowSeaLevel)).toBeNull();
  });
});
