import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { copy, fill } from '../../copy';
import { AREA_LINE } from '../../copy/areas';
import { TERM_WORD } from '../../copy/glossary';
import { HOUSE_HEADING, RULE_COPY } from '../../copy/rules';
import type { Rule } from '../../domain/rules/rule';
import type { AreaVerdict } from '../../domain/rules/verdict';
import { MIN_TAP } from '../../theme/tokens';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { AreaCard } from '../AreaCard';

function rule(
  id: string,
  direction: Rule['direction'],
  sentence: string,
  patch: Partial<Rule> = {},
): Rule {
  return {
    id,
    area: 'money',
    house: 2,
    direction,
    applies: () => true,
    sentence,
    values: { planet: 'Jupiter' },
    explain: 'exalted',
    ...patch,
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
    evidence.getByText(fill(RULE_COPY['occupant-dignity-2-Debilitated'], { planet: 'Guru' })),
  ).toBeTruthy();
  expect(evidence.getAllByRole('button').length).toBeGreaterThan(0);
});

it('names the word a rule turns on as a reader would write it', async () => {
  const own = rule('o', 'supports', 'occupant-dignity-2-Own', { explain: 'ownSign' });
  await show(verdict({ supporting: [own], opposing: [] }));
  await fireEvent.press(screen.getByTestId('area-money-why-control'));
  const evidence = within(screen.getByTestId('area-money-why'));
  expect(evidence.getByRole('button', { name: TERM_WORD.ownSign })).toHaveTextContent('Own sign');
  expect(evidence.queryByText('ownSign')).toBeNull();
});

it('names each house once, above the rules about it, in the area’s own order', async () => {
  // Money reads houses 2 and 11 and folds in 12. Rules arrive family by
  // family, so without grouping a house's rules are scattered through the list.
  const rules = [
    rule('r11', 'supports', 'occupant-dignity-11-Exalted', { house: 11 }),
    rule('r2', 'supports', 'lord-dignity-2-Own', { house: 2 }),
    rule('r12', 'supports', 'lord-dignity-12-Own', { house: 12 }),
    rule('r2b', 'supports', 'aspect-2-Exalted', { house: 2 }),
  ];
  await show(verdict({ supporting: rules, opposing: [] }));
  await fireEvent.press(screen.getByTestId('area-money-why-control'));
  const list = within(screen.getByTestId('area-money-why-for'));
  for (const house of [2, 11, 12] as const) {
    expect(list.getAllByText(HOUSE_HEADING[house] as string)).toHaveLength(1);
  }
  const order = list
    .getAllByText(/house: |this house/)
    .map((node) => String(node.props.children));
  expect(order).toEqual([
    HOUSE_HEADING[2],
    fill(RULE_COPY['lord-dignity-2-Own'], { planet: 'Guru' }),
    fill(RULE_COPY['aspect-2-Exalted'], { planet: 'Guru' }),
    HOUSE_HEADING[11],
    fill(RULE_COPY['occupant-dignity-11-Exalted'], { planet: 'Guru' }),
    HOUSE_HEADING[12],
    fill(RULE_COPY['lord-dignity-12-Own'], { planet: 'Guru' }),
  ]);
});

it('shows no marker when nothing is live and nothing is coming', async () => {
  await show(verdict());
  expect(screen.queryByTestId('area-money-live')).toBeNull();
  expect(screen.queryByTestId('area-money-coming')).toBeNull();
});

it('says which period makes an area active, and who runs it', async () => {
  await show(verdict(), { live: { level: 'now', planet: 'Saturn' } });
  expect(screen.getByTestId('area-money-live')).toHaveTextContent(
    fill(copy.areaLiveNow, { planet: 'Shani' }),
  );
  expect(copy.areaLiveNow).toMatch(/main period/);
});

it('says a sub-period makes it active when that is the tie', async () => {
  await show(verdict(), { live: { level: 'this-sub-period', planet: 'Mercury' } });
  expect(screen.getByTestId('area-money-live')).toHaveTextContent(
    fill(copy.areaLiveSubPeriod, { planet: 'Budha' }),
  );
  expect(copy.areaLiveSubPeriod).toMatch(/sub-period/);
});

it('dates what is coming in words, not as a code', async () => {
  await show(verdict(), {
    coming: [{ date: '2027-02-11', kind: 'planet-arriving', planet: 'Jupiter', house: 2 }],
  });
  const coming = screen.getByTestId('area-money-coming');
  expect(coming).toHaveTextContent(
    fill(copy.areaComingTransit, { date: '11 February 2027', planet: 'Guru' }),
  );
  expect(coming).not.toHaveTextContent(/2027-02-11/);
});

it.each(['strong', 'favourable', 'divided', 'quiet', 'strain'] as const)(
  'leads the %s band with a sentence about money, not about the tally',
  async (band) => {
    await show(verdict({ band }));
    expect(screen.getByText(AREA_LINE.money[band])).toBeTruthy();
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

it('leaves the note on how rules are counted to the screen, not each card', async () => {
  // Five cards saying the same sentence read as noise. The Reading screen
  // says it once, above them.
  await show(verdict());
  expect(within(screen.getByTestId('area-money')).queryByText(copy.areaWeighting)).toBeNull();
});

it('counts one rule in the singular', async () => {
  await show(verdict({ band: 'strong', supporting: [SUPPORT], opposing: [], ratio: 1 }));
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(copy.areaBasedOnOne)).toBeTruthy();
});

it('lets the band word wrap rather than collide with the rank', async () => {
  // The largest system text size has to hold: React Native defaults flexShrink
  // to 0, so without this the band word and the rank overflow the row instead
  // of reflowing. The project's other space-between rows set a gap.
  await show(verdict());
  const band = within(screen.getByTestId('area-money')).getByText(copy.areaFavourable);
  expect(StyleSheet.flatten(band.props.style).flexShrink).toBe(1);
});

it('names the area above its line, centred, as the card’s one heading', async () => {
  // The same shape as every section on Today: the name first, then the claim.
  await show(verdict());
  const headings = screen.getAllByRole('header');
  expect(headings).toHaveLength(1);
  expect(headings[0]).toHaveTextContent(copy.areaMoney);
  expect(StyleSheet.flatten(headings[0].props.style).textAlign).toBe('center');
});

it('puts the line straight under the name, then the band and the rank', async () => {
  await show(verdict());
  const card = within(screen.getByTestId('area-money'));
  const texts = card.getAllByText(/./).map((node) => String(node.props.children));
  const at = (text: string) => texts.indexOf(text);
  expect(at(copy.areaMoney)).toBe(0);
  expect(at(AREA_LINE.money.favourable)).toBe(1);
  expect(at(copy.areaFavourable)).toBeGreaterThan(1);
  expect(card.getByText(fill(copy.areaRank, { n: 1, of: 5 }))).toBeTruthy();
});

it('prints each rule once when the band is divided', async () => {
  await show(
    verdict({ band: 'divided', printBothSides: true, ratio: 0.5, opposing: [AGAINST, AGAINST] }),
  );
  await fireEvent.press(screen.getByTestId('area-money-why-control'));
  const sentence = fill(RULE_COPY[SUPPORT.sentence], { planet: 'Guru' });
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
