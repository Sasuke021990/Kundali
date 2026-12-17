import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { copy, DIGNITY, fill, PLANET } from '../../copy';
import { GLOSSARY } from '../../copy/glossary';
import { describeDob } from '../../domain/time';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { DashaCard, type DashaCardProps } from '../DashaCard';

const LEVELS: DashaCardProps['levels'] = {
  chapter: { lord: 'Saturn', end: '2034-04-07' },
  period: { lord: 'Moon', end: '2027-10-10' },
  stretch: { lord: 'Saturn', end: '2027-02-11' },
};

const BASE: DashaCardProps = {
  name: 'Asha',
  isSelf: true,
  levels: LEVELS,
  dignity: 'Own',
  nextChange: { date: '2027-02-11', planet: 'Mercury', level: 'stretch' },
};

const show = async (props: Partial<DashaCardProps> = {}) => {
  await render(
    <ThemeProvider>
      <DashaCard {...BASE} {...props} />
    </ThemeProvider>,
  );
  return within(screen.getByTestId('dasha'));
};

/** The three levels, the lord and its dignity are the working, behind a tap. */
const openWorking = async (card: ReturnType<typeof within>) => {
  await fireEvent.press(card.getByTestId('dasha-why-control'));
  return within(card.getByTestId('dasha-why'));
};

it('dates the chapter by its own end, not by a sub-period’s', async () => {
  const card = await show();
  expect(card.getByText('Your Shani chapter runs to April 2034.')).toBeTruthy();
  expect(card.getByText('Mahadasha')).toBeTruthy();
});

it('says which level the next change belongs to', async () => {
  const card = await show();
  expect(
    card.getByText(
      'Next change on 11 February 2027, when Budha takes over the current stretch.',
    ),
  ).toBeTruthy();
});

it.each([
  ['chapter', 'takes over the current chapter.'],
  ['period', 'takes over the current period.'],
  ['stretch', 'takes over the current stretch.'],
] as const)('has a whole sentence for a %s changing next', async (level, ending) => {
  const card = await show({ nextChange: { date: '2027-02-11', planet: 'Mercury', level } });
  expect(card.getByText(new RegExp(`${ending.replace('.', '\\.')}$`))).toBeTruthy();
});

it('names someone else’s chapter as theirs, never as the reader’s', async () => {
  const card = await show({ name: 'Shashi', isSelf: false });
  expect(card.getByText('Shashi’s Shani chapter runs to April 2034.')).toBeTruthy();
  expect(card.queryByText(/Your Shani chapter/)).toBeNull();
});

it('does not repeat the name the switcher above already shows', async () => {
  const card = await show();
  expect(card.queryByText('Asha')).toBeNull();
});

it('lists all three levels in the working, each with its own date', async () => {
  const why = await openWorking(await show());
  expect(why.getByText('Shani, to 7 April 2034')).toBeTruthy();
  expect(why.getByText('Chandra, to 10 October 2027')).toBeTruthy();
  expect(why.getByText('Shani, to 11 February 2027')).toBeTruthy();
});

it.each([
  [copy.todayLevelChapter, GLOSSARY.mahadasha],
  [copy.todayLevelPeriod, GLOSSARY.antardasha],
  [copy.todayLevelStretch, GLOSSARY.pratyantardasha],
])('explains the word behind %s, by its own name', async (label, entry) => {
  const why = await openWorking(await show());
  await fireEvent.press(why.getByRole('button', { name: label }));
  expect(screen.getByText(entry.what)).toBeTruthy();
});

it('keeps the working behind the tap, not on the surface', async () => {
  const card = await show();
  expect(card.queryByText('Chandra, to 10 October 2027')).toBeNull();
  expect(card.queryByText(PLANET.Saturn)).toBeNull();
});

it('says what the lord stands for and how it sits, naming it both times', async () => {
  const why = await openWorking(await show());
  expect(why.getByText(/^Shani stands for work, delay, discipline, repair/)).toBeTruthy();
  expect(
    why.getByText('Shani sits in a sign it rules, so it works comfortably and effectively.'),
  ).toBeTruthy();
});

it('says nothing about strength when no chart was saved', async () => {
  const why = await openWorking(await show({ dignity: null }));
  expect(why.getByText(PLANET.Saturn)).toBeTruthy();
  for (const sentence of Object.values(DIGNITY)) {
    expect(why.queryByText(fill(sentence, { planet: 'Shani' }))).toBeNull();
  }
});

it('names the three lords without dates when the server sent none', async () => {
  // `periods` and `next_lords` are optional in the contract, and an answer
  // saved by an older build has neither.
  const undated = {
    chapter: { lord: 'Saturn', end: null },
    period: { lord: 'Moon', end: null },
    stretch: { lord: 'Saturn', end: null },
  } as const;
  const card = await show({ levels: undated, nextChange: null });
  expect(card.getByText('Your Shani chapter is running.')).toBeTruthy();
  expect(card.queryByText(/Next change/)).toBeNull();
  const why = await openWorking(card);
  expect(why.getByText('Chandra')).toBeTruthy();
  expect(why.getAllByText('Shani')).toHaveLength(2);
  expect(why.queryByText(/, to /)).toBeNull();
});

it('names someone else’s undated chapter as theirs too', async () => {
  const card = await show({
    name: 'Shashi',
    isSelf: false,
    levels: { ...LEVELS, chapter: { lord: 'Saturn', end: null } },
  });
  expect(card.getByText('Shashi’s Shani chapter is running.')).toBeTruthy();
});

it('dates a saved reading, so an old one is not taken for today’s', async () => {
  const why = await openWorking(await show({ savedOn: '2026-12-05' }));
  expect(
    why.getByText(fill(copy.chartCalculatedOn, { date: describeDob('2026-12-05') })),
  ).toBeTruthy();
});
