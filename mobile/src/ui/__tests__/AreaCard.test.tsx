import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { copy, fill } from '../../copy';
import { RULE_COPY } from '../../copy/rules';
import type { Rule } from '../../domain/rules/rule';
import type { AreaVerdict } from '../../domain/rules/verdict';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { AreaCard } from '../AreaCard';

function rule(id: string, direction: Rule['direction'], sentence: string): Rule {
  return {
    id,
    area: 'money',
    house: 2,
    direction,
    applies: () => true,
    sentence,
    values: { planet: 'Jupiter' },
    explain: 'exalted',
  };
}

const SUPPORT = rule('a', 'supports', 'occupant-dignity-2-Exalted');
const AGAINST = rule('b', 'against', 'occupant-dignity-2-Debilitated');

function verdict(patch: Partial<AreaVerdict> = {}): AreaVerdict {
  return {
    area: 'money',
    band: 'favourable',
    supporting: [SUPPORT, SUPPORT],
    opposing: [AGAINST],
    ratio: 2 / 3,
    printBothSides: false,
    ...patch,
  };
}

async function show(
  verdictValue: AreaVerdict,
  extra: Partial<React.ComponentProps<typeof AreaCard>> = {},
) {
  return render(
    <ThemeProvider>
      <AreaCard verdict={verdictValue} rank={1} of={5} live={null} coming={[]} {...extra} />
    </ThemeProvider>,
  );
}

it('says where the area stands and how many rules said so', async () => {
  await show(verdict());
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(copy.areaFavourable)).toBeTruthy();
  expect(card.getByText(fill(copy.areaRank, { n: 1, of: 5 }))).toBeTruthy();
  expect(card.getByText(fill(copy.areaBasedOn, { n: 3 }))).toBeTruthy();
});

it('prints both sides of a divided area and no single verdict', async () => {
  await show(verdict({ band: 'divided', printBothSides: true, ratio: 0.5, opposing: [AGAINST, AGAINST] }));
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(copy.areaSupporting)).toBeTruthy();
  expect(card.getByText(copy.areaOpposing)).toBeTruthy();
  expect(card.getByText(copy.areaDividedNote)).toBeTruthy();
  expect(card.queryByTestId('area-money-prose')).toBeNull();
});

it('says nothing notable rather than a ratio for a quiet area', async () => {
  await show(verdict({ band: 'quiet', supporting: [], opposing: [], ratio: null }));
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(copy.areaQuiet)).toBeTruthy();
  expect(card.getByText(copy.areaQuietNote)).toBeTruthy();
  expect(card.queryByText(fill(copy.areaBasedOn, { n: 0 }))).toBeNull();
});

it('opens the rules behind a verdict, each with the word it turns on', async () => {
  await show(verdict());
  await fireEvent.press(screen.getByText(fill(copy.areaBasedOn, { n: 3 })));
  const evidence = within(screen.getByTestId('area-money-evidence'));
  expect(
    evidence.getByText(fill(RULE_COPY['occupant-dignity-2-Debilitated'], { planet: 'Jupiter' })),
  ).toBeTruthy();
  expect(evidence.getAllByRole('button').length).toBeGreaterThan(0);
});

it('shows no marker when nothing is live and nothing is coming', async () => {
  await show(verdict());
  expect(screen.queryByTestId('area-money-live')).toBeNull();
  expect(screen.queryByTestId('area-money-coming')).toBeNull();
});

it('marks an area active now, and dates what is coming', async () => {
  await show(verdict(), {
    live: 'now',
    coming: [{ date: '2027-02-11', kind: 'planet-arriving', planet: 'Jupiter', house: 2 }],
  });
  expect(screen.getByTestId('area-money-live')).toHaveTextContent(copy.areaLiveNow);
  expect(screen.getByTestId('area-money-coming')).toHaveTextContent(
    new RegExp(fill(copy.areaComingTransit, { date: '2027-02-11', planet: 'Jupiter' })),
  );
});

it.each([
  ['strong', copy.areaStrongNote],
  ['favourable', copy.areaFavourableNote],
  ['strain', copy.areaStrainNote],
] as const)('writes a paragraph for the %s band, which the spec asks one of', async (band, prose) => {
  await show(verdict({ band }));
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByTestId('area-money-prose')).toHaveTextContent(prose);
});

it('hedges the paragraph for an area under strain', async () => {
  // Row 5 is the harshest thing on the screen, and a bare label is harsher
  // still. The hedge has to say what the reading does not claim. It avoids the
  // word "forecast", which in this app names a different screen.
  await show(verdict({ band: 'strain', supporting: [SUPPORT], opposing: [AGAINST, AGAINST, AGAINST] }));
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByTestId('area-money-prose')).toHaveTextContent(/not what will happen/);
});

it('prints no paragraph for a quiet area', async () => {
  await show(verdict({ band: 'quiet', supporting: [], opposing: [], ratio: null }));
  expect(within(screen.getByTestId('area-money')).queryByTestId('area-money-prose')).toBeNull();
});

it('says the rules are counted, not weighed, wherever it counts them', async () => {
  // The honesty of the whole approach rests on this line: equal weighting is
  // shipped visibly rather than hidden in a priority table.
  await show(verdict());
  expect(within(screen.getByTestId('area-money')).getByText(copy.areaWeighting)).toBeTruthy();
});

it('counts one rule in the singular', async () => {
  await show(verdict({ band: 'strong', supporting: [SUPPORT], opposing: [], ratio: 1 }));
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(copy.areaBasedOnOne)).toBeTruthy();
});

it('lets the title wrap rather than collide with the rank', async () => {
  // The largest system text size has to hold: React Native defaults flexShrink
  // to 0, so without this the serif title and the rank overflow the row
  // instead of reflowing. The project's other space-between rows set a gap.
  await show(verdict());
  const title = within(screen.getByTestId('area-money')).getByText(copy.areaMoney);
  const style = StyleSheet.flatten(title.props.style);
  expect(style.flexShrink).toBe(1);
});

it('heads the card with the name of the area', async () => {
  await show(verdict());
  expect(screen.getByRole('header', { name: copy.areaMoney })).toBeTruthy();
});
