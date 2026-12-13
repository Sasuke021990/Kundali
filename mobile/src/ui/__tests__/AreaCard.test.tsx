import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { copy, fill } from '../../copy';
import { AREA_LINE } from '../../copy/areas';
import { RULE_COPY } from '../../copy/rules';
import type { Rule } from '../../domain/rules/rule';
import type { AreaVerdict } from '../../domain/rules/verdict';
import { MIN_TAP } from '../../theme/tokens';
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

it('shows both sides of a divided area and names neither a winner', async () => {
  await show(verdict({ band: 'divided', printBothSides: true, ratio: 0.5, opposing: [AGAINST, AGAINST] }));
  expect(screen.getByText(AREA_LINE.money.divided)).toBeTruthy();
  await fireEvent.press(screen.getByTestId('area-money-why-control'));
  const panel = within(screen.getByTestId('area-money-why'));
  expect(panel.getByTestId('area-money-why-for')).toBeTruthy();
  expect(panel.getByTestId('area-money-why-against')).toBeTruthy();
  expect(screen.getByText(copy.areaOpposing)).toBeTruthy();
});

it('says nothing notable rather than a ratio for a quiet area', async () => {
  await show(verdict({ band: 'quiet', supporting: [], opposing: [], ratio: null }));
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(AREA_LINE.money.quiet)).toBeTruthy();
  expect(card.getByText(copy.areaQuiet)).toBeTruthy();
  expect(card.queryByText(fill(copy.areaBasedOn, { n: 0 }))).toBeNull();
});

it('opens the rules behind a verdict, each with the word it turns on', async () => {
  await show(verdict());
  await fireEvent.press(screen.getByTestId('area-money-why-control'));
  const evidence = within(screen.getByTestId('area-money-why'));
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

it.each(['strong', 'favourable', 'divided', 'quiet', 'strain'] as const)(
  'leads the %s band with a sentence about money, not about the tally',
  async (band) => {
    await show(verdict({ band }));
    const heading = screen.getByText(AREA_LINE.money[band]);
    expect(heading.props.accessibilityRole).toBe('header');
    expect(AREA_LINE.money[band]).toMatch(/money|Money/);
  },
);

it('hedges the paragraph for an area under strain', async () => {
  // Row 5 is the harshest thing on the screen, and a bare label is harsher
  // still. The hedge has to say what the reading does not claim. It avoids the
  // word "forecast", which in this app names a different screen.
  await show(verdict({ band: 'strain', supporting: [SUPPORT], opposing: [AGAINST, AGAINST, AGAINST] }));
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(copy.areaStrainHedge)).toHaveTextContent(/not what will happen/);
});

it('hedges only the harshest band', async () => {
  await show(verdict({ band: 'favourable' }));
  expect(screen.queryByText(copy.areaStrainHedge)).toBeNull();
});

it('offers a quiet area nothing to open', async () => {
  await show(verdict({ band: 'quiet', supporting: [], opposing: [], ratio: null }));
  expect(screen.queryByTestId('area-money-why-control')).toBeNull();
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

it('gives the card one heading, and it is the plain line', async () => {
  await show(verdict());
  const headings = screen.getAllByRole('header');
  expect(headings).toHaveLength(1);
  expect(headings[0]).toHaveTextContent(AREA_LINE.money.favourable);
});

it('leads with the line for this area and this band', async () => {
  await show(verdict());
  const heading = screen.getByText(AREA_LINE.money.favourable);
  expect(heading.props.accessibilityRole).toBe('header');
});

it('keeps the area name, the band and the rank beneath the line', async () => {
  await show(verdict());
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(copy.areaMoney).props.accessibilityRole).not.toBe('header');
  expect(card.getByText(copy.areaFavourable)).toBeTruthy();
  expect(card.getByText(fill(copy.areaRank, { n: 1, of: 5 }))).toBeTruthy();
});

it('prints each rule once when the band is divided', async () => {
  await show(
    verdict({ band: 'divided', printBothSides: true, ratio: 0.5, opposing: [AGAINST, AGAINST] }),
  );
  await fireEvent.press(screen.getByTestId('area-money-why-control'));
  const sentence = fill(RULE_COPY[SUPPORT.sentence], SUPPORT.values);
  expect(screen.getAllByText(sentence)).toHaveLength(2);
});

it('offers nothing to open when no rule fired', async () => {
  await show(verdict({ band: 'quiet', supporting: [], opposing: [], ratio: 0, printBothSides: false }));
  expect(screen.getByText(AREA_LINE.money.quiet)).toBeTruthy();
  expect(screen.queryByText(copy.whyThis)).toBeNull();
});

it('still says how many rules it stands on', async () => {
  await show(verdict());
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(fill(copy.areaBasedOn, { n: 3 }))).toBeTruthy();
});

it('lets the longest line wrap rather than clipping it', async () => {
  // The band words and the ratio do not change the layout, so asserting the
  // control's own minHeight here would read back a constant and pass for any
  // line at any text size. What a long line actually needs is a heading that
  // is allowed to grow: no line cap and no fixed height anywhere on it.
  const longest = AREA_LINE.partnership.favourable;
  expect(longest.length).toBeGreaterThan(55);

  await show(verdict({ area: 'partnership', band: 'favourable' }));

  const heading = screen.getByText(longest);
  expect(heading.props.numberOfLines).toBeUndefined();
  const style = StyleSheet.flatten(heading.props.style) as {
    height?: number;
    maxHeight?: number;
    lineHeight?: number;
  };
  expect(style.height).toBeUndefined();
  expect(style.maxHeight).toBeUndefined();
});

it('keeps the panel tappable at a text size that wraps the line', async () => {
  // The tap target is a minimum, not a height, so it survives a heading that
  // grows. Measured on the rendered control rather than read off the module.
  await show(verdict({ area: 'partnership', band: 'favourable' }));

  const control = screen.getByTestId('area-partnership-why-control');
  const flat = StyleSheet.flatten(control.props.style) as { minHeight?: number; height?: number };
  expect(flat.minHeight).toBeGreaterThanOrEqual(MIN_TAP);
  expect(flat.height).toBeUndefined();
});
