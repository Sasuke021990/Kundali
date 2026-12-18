import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { copy, fill } from '../../copy';
import { AREA_COVERS, AREA_DAY, AREA_LINE, AREA_LINE_UNOPPOSED } from '../../copy/areas';
import { TERM_WORD } from '../../copy/glossary';
import { HOUSE_HEADING, RULE_COPY } from '../../copy/rules';
import type { Rule } from '../../domain/rules/rule';
import type { AreaVerdict } from '../../domain/rules/verdict';
import { MIN_TAP, radius } from '../../theme/tokens';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { AreaCard } from '../AreaCard';
import { AreaTile } from '../AreaTile';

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
      <AreaCard
        verdict={verdictValue}
        sex="female"
        live={null}
        liveUntil={null}
        coming={[]}
        onCollapse={jest.fn()}
        {...extra}
      />
    </ThemeProvider>,
  );
}

it('says where the area stands in a plain word, with no rank and no count', async () => {
  await show(verdict());
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText('Mostly good')).toBeTruthy();
  expect(card.queryByText(/\d of \d/)).toBeNull();
  expect(card.queryByText(/Based on/)).toBeNull();
});

it('shows both sides of a divided area and names neither a winner', async () => {
  await show(verdict({ band: 'divided', printBothSides: true, ratio: 0.5, opposing: [AGAINST, AGAINST] }));
  expect(screen.getByText(AREA_LINE.money.divided)).toBeTruthy();
  await fireEvent.press(screen.getByTestId('area-money-why-control'));
  const panel = within(screen.getByTestId('area-money-why'));
  expect(panel.getByTestId('area-money-why-for')).toBeTruthy();
  expect(panel.getByTestId('area-money-why-against')).toBeTruthy();
  expect(panel.getByText(copy.areaOpposing)).toBeTruthy();
});

it('says nothing notable rather than a ratio for a quiet area', async () => {
  await show(verdict({ band: 'quiet', supporting: [], opposing: [], ratio: null }));
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(AREA_LINE.money.quiet)).toBeTruthy();
  expect(card.getByText(copy.areaQuiet)).toBeTruthy();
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
  expect(evidence.getByRole('button', { name: TERM_WORD.ownSign })).toHaveTextContent('What is an own sign?');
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

it('says which period makes an area active, and until when', async () => {
  await show(verdict(), { live: { level: 'now', planet: 'Saturn' }, liveUntil: '2034-04-07' });
  expect(screen.getByTestId('area-money-live')).toHaveTextContent(
    'Active now: Shani’s period, until 7 April 2034, works through this area.',
  );
});

it('says a sub-period makes it active when that is the tie', async () => {
  await show(verdict(), { live: { level: 'this-sub-period', planet: 'Mercury' }, liveUntil: '2027-10-10' });
  expect(screen.getByTestId('area-money-live')).toHaveTextContent(
    'Active now: Budha’s sub-period, until 10 October 2027, works through this area.',
  );
});

it('leaves the end out when the period has no end date saved', async () => {
  await show(verdict(), { live: { level: 'now', planet: 'Saturn' } });
  expect(screen.getByTestId('area-money-live')).toHaveTextContent(
    'Active now: Shani’s period works through this area.',
  );
});

const COMING = [
  { date: '2027-02-11', kind: 'period-changing', planet: 'Mercury', house: 2, level: 'pratyantardasha' },
  { date: '2034-04-07', kind: 'period-changing', planet: 'Mercury', house: 2, level: 'mahadasha' },
] as const;

it('dates only the nearest thing coming, in words, not as a code', async () => {
  await show(verdict(), { coming: [...COMING] });
  const coming = screen.getByTestId('area-money-coming');
  expect(coming).toHaveTextContent(
    'Coming: from 11 February 2027, this area comes under Budha’s short sub-period.',
  );
  expect(coming).not.toHaveTextContent(/2034|2027-02-11/);
});

it('says a slow planet arriving in its own words', async () => {
  await show(verdict(), {
    coming: [{ date: '2027-02-11', kind: 'planet-arriving', planet: 'Jupiter', house: 2 }],
  });
  expect(screen.getByTestId('area-money-coming')).toHaveTextContent(
    'Coming: from 11 February 2027, Guru moves into this part of the chart.',
  );
});

it('says only what is active while something is', async () => {
  await show(verdict(), { live: { level: 'now', planet: 'Saturn' }, liveUntil: '2034-04-07', coming: [...COMING] });
  expect(screen.getByTestId('area-money-live')).toBeTruthy();
  expect(screen.queryByTestId('area-money-coming')).toBeNull();
});

it('reads the same on anyone’s chart: the card never says "your"', async () => {
  await show(verdict(), { coming: [...COMING] });
  expect(within(screen.getByTestId('area-money')).queryByText(/\byour\b/i)).toBeNull();
});

it.each(['strong', 'favourable', 'divided', 'quiet', 'strain'] as const)(
  'leads the %s band with a sentence about money, not about the tally',
  async (band) => {
    await show(verdict({ band }));
    expect(screen.getByText(AREA_LINE.money[band])).toBeTruthy();
    expect(AREA_LINE.money[band]).toMatch(/money|Money/);
  },
);

it('offers a quiet area nothing to open', async () => {
  await show(verdict({ band: 'quiet', supporting: [], opposing: [], ratio: null }));
  expect(screen.queryByTestId('area-money-why-control')).toBeNull();
});

it('keeps the note on how rules are counted inside Why this', async () => {
  // A note on method, so it sits with the rules a reader opens, not on the face
  // of five cards where it read as the same sentence five times.
  await show(verdict());
  expect(screen.queryByText(copy.areaWeighting)).toBeNull();
  await fireEvent.press(screen.getByTestId('area-money-why-control'));
  expect(within(screen.getByTestId('area-money-why')).getByText(copy.areaWeighting)).toBeTruthy();
});

it('names the area above its line, at the left, as the card’s one heading', async () => {
  // The same shape as every section on Today: the name first, then the claim.
  await show(verdict());
  const headings = screen.getAllByRole('header');
  expect(headings).toHaveLength(1);
  expect(headings[0]).toHaveTextContent(copy.areaMoney);
  expect(StyleSheet.flatten(headings[0].props.style).textAlign).not.toBe('center');
});

it('puts the band word under the name, then the line about the area', async () => {
  await show(verdict());
  const card = within(screen.getByTestId('area-money'));
  // Words only: the arrow beside them is an icon glyph, not text to read.
  const texts = card
    .getAllByText(/[A-Za-z]/)
    .map((node) => String(node.props.children));
  expect(texts.slice(0, 4)).toEqual([
    copy.areaMoney,
    copy.areaFavourable,
    AREA_COVERS.money,
    AREA_LINE.money.favourable,
  ]);
});

it('prints each rule once when the band is divided', async () => {
  await show(
    verdict({ band: 'divided', printBothSides: true, ratio: 0.5, opposing: [AGAINST, AGAINST] }),
  );
  await fireEvent.press(screen.getByTestId('area-money-why-control'));
  const sentence = fill(RULE_COPY[SUPPORT.sentence], { planet: 'Guru' });
  expect(within(screen.getByTestId('area-money-why')).getAllByText(sentence)).toHaveLength(2);
});

it('offers nothing to open when no rule fired', async () => {
  await show(verdict({ band: 'quiet', supporting: [], opposing: [], ratio: 0, printBothSides: false }));
  expect(screen.getByText(AREA_LINE.money.quiet)).toBeTruthy();
  expect(screen.queryByText(copy.whyThis)).toBeNull();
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

it('does not say a few things point the other way when nothing does', async () => {
  await show(verdict({ band: 'favourable', supporting: [SUPPORT, SUPPORT], opposing: [], ratio: 1 }));
  const card = within(screen.getByTestId('area-money'));
  expect(card.getByText(AREA_LINE_UNOPPOSED.money)).toBeTruthy();
  expect(card.queryByText(AREA_LINE.money.favourable)).toBeNull();
});

it('keeps the mostly good line when something does point the other way', async () => {
  await show(verdict());
  expect(within(screen.getByTestId('area-money')).getByText(AREA_LINE.money.favourable)).toBeTruthy();
});

it('folds back into its tile when its top row is tapped', async () => {
  const onCollapse = jest.fn();
  await show(verdict(), { onCollapse });
  const top = screen.getByTestId('area-money-top');
  expect(top.props.accessibilityRole).toBe('button');
  await fireEvent.press(top);
  expect(onCollapse).toHaveBeenCalledTimes(1);
});

describe('an open area says more than its verdict', () => {
  const STRONG_CLAIM = fill(RULE_COPY['occupant-dignity-2-Exalted'], { planet: 'Guru' });
  const WEAK_CLAIM = fill(RULE_COPY['occupant-dignity-2-Debilitated'], { planet: 'Guru' });

  it('says what the area covers', async () => {
    await show(verdict());
    expect(within(screen.getByTestId('area-money')).getByText(AREA_COVERS.money)).toBeTruthy();
  });

  it('leads with what helps, each reason with what it means', async () => {
    await show(verdict());
    const helps = within(screen.getByTestId('area-money-helps'));
    expect(helps.getByText(copy.areaHelpsLabel)).toBeTruthy();
    expect(helps.getByText(STRONG_CLAIM)).toBeTruthy();
    expect(
      helps.getByText('Tradition links Guru with growth and wisdom, and here it adds those to this area.'),
    ).toBeTruthy();
    // The same rule twice is one reason, not two.
    expect(helps.getAllByText(STRONG_CLAIM)).toHaveLength(1);
  });

  it('then says what works against it, the same way', async () => {
    await show(verdict());
    const against = within(screen.getByTestId('area-money-against'));
    expect(against.getByText(copy.areaAgainstLabel)).toBeTruthy();
    expect(against.getByText(WEAK_CLAIM)).toBeTruthy();
    expect(
      against.getByText(
        'Tradition links Guru with growth and wisdom, and here it gives less of them to this area.',
      ),
    ).toBeTruthy();
  });

  it('leads with two reasons at most; the rest stay under Why this', async () => {
    const own = rule('o', 'supports', 'occupant-dignity-2-Own', { explain: 'ownSign' });
    const aspect = rule('p', 'supports', 'aspect-2-Exalted', { explain: 'aspect' });
    await show(verdict({ supporting: [SUPPORT, own, aspect], opposing: [] }));
    const helps = within(screen.getByTestId('area-money-helps'));
    expect(helps.getAllByText(/^Tradition links/)).toHaveLength(2);
    expect(screen.queryByTestId('area-money-against')).toBeNull();
  });

  it('reads what the band means day to day, under its own label', async () => {
    await show(verdict());
    const day = within(screen.getByTestId('area-money-day'));
    expect(day.getByText(copy.areaDayLabel)).toBeTruthy();
    expect(day.getByText(AREA_DAY.money.favourable)).toBeTruthy();
  });

  it('gives a quiet area its day-to-day reading and no reasons to lead with', async () => {
    await show(verdict({ band: 'quiet', supporting: [], opposing: [], ratio: 0, printBothSides: false }));
    expect(screen.getByText(AREA_DAY.money.quiet)).toBeTruthy();
    expect(screen.queryByTestId('area-money-helps')).toBeNull();
    expect(screen.queryByTestId('area-money-against')).toBeNull();
  });
});

describe('an area looks the same open and closed', () => {
  async function both() {
    const value = verdict();
    return render(
      <ThemeProvider>
        <AreaTile verdict={{ ...value, area: 'home' }} sex="female" live={false} onOpen={jest.fn()} />
        <AreaCard
          verdict={value}
          sex="female"
          live={null}
          liveUntil={null}
          coming={[]}
          onCollapse={jest.fn()}
        />
      </ThemeProvider>,
    );
  }

  it('keeps the band word the same size when the area opens', async () => {
    await both();
    const closed = within(screen.getByTestId('area-tile-home')).getByText(copy.areaFavourable);
    const open = within(screen.getByTestId('area-money')).getByText(copy.areaFavourable);
    const size = (node: typeof open) => {
      const style = StyleSheet.flatten(node.props.style);
      return [style.fontSize, style.fontWeight, style.fontFamily];
    };
    expect(size(open)).toEqual(size(closed));
  });

  it('sets every picture in the same rounded white frame, open or closed', async () => {
    await both();
    for (const id of ['area-tile-home-picture', 'area-money-picture']) {
      const frame = StyleSheet.flatten(screen.getByTestId(id, { includeHiddenElements: true }).props.style);
      expect([id, frame]).toEqual([
        id,
        expect.objectContaining({
          width: 88,
          height: 88,
          borderRadius: radius.md,
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
        }),
      ]);
    }
  });

  it('gives the icon that stands in for a picture the same frame', async () => {
    await show(verdict({ area: 'self' }), { sex: null });
    const frame = StyleSheet.flatten(
      screen.getByTestId('area-self-picture', { includeHiddenElements: true }).props.style,
    );
    expect(frame).toEqual(expect.objectContaining({ width: 88, height: 88, borderRadius: radius.md }));
    expect(screen.getByTestId('area-self-icon', { includeHiddenElements: true })).toBeTruthy();
  });
});
