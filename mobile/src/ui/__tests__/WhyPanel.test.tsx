import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { copy } from '../../copy';
import { GLOSSARY, termQuestion, type GlossaryKey } from '../../copy/glossary';
import { MIN_TAP } from '../../theme/tokens';
import { ThemeProvider } from '../../theme/ThemeProvider';
import type { Reason } from '../reason';
import { Text } from '../Text';
import { WhyPanel } from '../WhyPanel';

const show = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

const forIt: Reason[] = [
  { id: 'a', claim: 'The lord of the second sits in its own sign.', term: 'aspect' },
  { id: 'b', claim: 'Jupiter looks at the eleventh.', term: 'aspect' },
];
const against: Reason[] = [{ id: 'c', claim: 'Saturn sits in the second.', term: 'aspect' }];

it('shows nothing at all when both lists are empty', async () => {
  await show(<WhyPanel reasons={[]} testID="why" />);
  expect(screen.queryByText(copy.whyThis)).toBeNull();
  expect(screen.queryByTestId('why')).toBeNull();
  expect(screen.queryByTestId('why-control')).toBeNull();
});

it('opens to its reasons and closes again', async () => {
  await show(<WhyPanel reasons={forIt} testID="why" />);
  expect(screen.queryByText(forIt[0].claim)).toBeNull();
  await fireEvent.press(screen.getByText(copy.whyThis));
  expect(screen.getByText(forIt[0].claim)).toBeTruthy();
  expect(screen.getByText(forIt[1].claim)).toBeTruthy();
  await fireEvent.press(screen.getByText(copy.whyThis));
  expect(screen.queryByText(forIt[0].claim)).toBeNull();
});

it('puts the rules that point the other way under their own label', async () => {
  await show(<WhyPanel reasons={forIt} against={against} testID="why" />);
  await fireEvent.press(screen.getByText(copy.whyThis));
  expect(screen.getByText(copy.areaOpposing)).toBeTruthy();
  expect(screen.getByText(against[0].claim)).toBeTruthy();
});

it('opens for a card that has only rules pointing the other way', async () => {
  await show(<WhyPanel reasons={[]} against={against} testID="why" />);
  await fireEvent.press(screen.getByText(copy.whyThis));
  expect(screen.getByText(against[0].claim)).toBeTruthy();
});

it('still shows a reason whose term the glossary has never met', async () => {
  const stranger: Reason[] = [
    { id: 'z', claim: 'Something the glossary has not met.', term: 'notAKey' as GlossaryKey },
  ];
  await show(<WhyPanel reasons={stranger} testID="why" />);
  await fireEvent.press(screen.getByText(copy.whyThis));
  expect(screen.getByText('Something the glossary has not met.')).toBeTruthy();
  expect(screen.getByText('notAKey')).toBeTruthy();
});

it('says whether it is open, and is big enough to hit', async () => {
  await show(<WhyPanel reasons={forIt} testID="why" />);
  const control = screen.getByTestId('why-control');
  expect(control.props.accessibilityState.expanded).toBe(false);
  expect(StyleSheetFlatten(control.props.style).minHeight).toBeGreaterThanOrEqual(MIN_TAP);
  await fireEvent.press(control);
  expect(screen.getByTestId('why-control').props.accessibilityState.expanded).toBe(true);
});

function StyleSheetFlatten(style: unknown): { minHeight?: number } {
  return Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : (style ?? {});
}

it('shows a card its own rows when it brings them', async () => {
  // A ladder has a yes or no and a deciding marker per row, and a tally has
  // scores: shapes a flat list of claims cannot carry. The gesture, the label
  // and the testID stay this component's; the body is the card's.
  await show(
    <WhyPanel testID="own" reasons={[]}>
      <Text testID="own-body">the card&apos;s own working</Text>
    </WhyPanel>,
  );

  expect(screen.queryByTestId('own-body')).toBeNull();
  await fireEvent.press(screen.getByTestId('own-control'));

  expect(screen.getByTestId('own-body')).toBeTruthy();
});

it('offers nothing when it has neither rows nor reasons', async () => {
  await show(<WhyPanel testID="bare" reasons={[]} />);

  expect(screen.queryByTestId('bare-control')).toBeNull();
});

it('names both lists, not only the one pointing the other way', async () => {
  // An unnamed group above a named one reads as if the second were a footnote
  // to the first. Both are groups of rules, and both say which.
  await show(<WhyPanel reasons={forIt} against={against} testID="why" />);
  await fireEvent.press(screen.getByTestId('why-control'));

  expect(screen.getByText(copy.areaSupporting)).toBeTruthy();
  expect(screen.getByText(copy.areaOpposing)).toBeTruthy();
});

it('shows a note on method first, and only once open', async () => {
  await show(<WhyPanel reasons={forIt} note="Counted, not weighed." testID="why" />);
  expect(screen.queryByText('Counted, not weighed.')).toBeNull();
  await fireEvent.press(screen.getByText(copy.whyThis));
  const texts = screen.getAllByText(/./).map((node) => String(node.props.children));
  expect(texts.indexOf('Counted, not weighed.')).toBe(texts.indexOf(copy.whyThis) + 1);
});

describe('the word a reason turns on', () => {
  it('is offered as a question, so it does not read as a stray word', async () => {
    const asked: Reason[] = [
      { id: 'h', claim: 'The ruler of this house sits in the first house.', term: 'house' },
      { id: 'a', claim: 'Mangala casts its aspect on this house.', term: 'aspect' },
      { id: 't', claim: 'The day’s star counts badly from the birth star.', term: 'taraBala' },
    ];
    await render(
      <ThemeProvider>
        <WhyPanel reasons={asked} testID="why" />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByTestId('why-control'));
    const panel = within(screen.getByTestId('why'));
    expect(panel.getByRole('button', { name: 'House' })).toHaveTextContent('What is a house?');
    expect(panel.getByRole('button', { name: 'Aspect' })).toHaveTextContent('What is an aspect?');
    expect(panel.getByRole('button', { name: 'Tara Bala' })).toHaveTextContent('What is Tara Bala?');
    expect(panel.queryByText('House')).toBeNull();
  });

  it('has a question for every word the glossary explains', () => {
    for (const key of Object.keys(GLOSSARY) as GlossaryKey[]) {
      expect([key, termQuestion(key)]).toEqual([key, expect.stringMatching(/^What (is|are|does) .+\?$/)]);
    }
  });
});
