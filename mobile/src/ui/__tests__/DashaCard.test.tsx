import { fireEvent, render, screen, within } from '@testing-library/react-native';
import React from 'react';

import { copy, DIGNITY, fill, PLANET } from '../../copy';
import { describeDob } from '../../domain/time';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { DashaCard, type DashaCardProps } from '../DashaCard';

const BASE: DashaCardProps = {
  name: 'Asha',
  period: 'Saturn-Moon-Saturn',
  timezone: 'Asia/Kolkata',
  lord: 'Saturn',
  dignity: 'Own',
  nextChange: { date: '2027-02-11', planet: 'Mercury' },
};

const show = async (props: Partial<DashaCardProps> = {}) => {
  await render(
    <ThemeProvider>
      <DashaCard {...BASE} {...props} />
    </ThemeProvider>,
  );
  return within(screen.getByTestId('dasha'));
};

/** The three periods, the lord and its dignity are the working, behind a tap. */
const openWorking = async (card: ReturnType<typeof within>) => {
  await fireEvent.press(card.getByTestId('dasha-why-control'));
  return card;
};

it('says what the chapter is about', async () => {
  const card = await openWorking(await show());
  expect(card.getByText(PLANET.Saturn)).toBeTruthy();
});

it('says whether the lord is strong in this chart', async () => {
  const card = await openWorking(await show());
  expect(card.getByText(DIGNITY.Own)).toBeTruthy();
});

it('says when the next change comes and who takes over', async () => {
  const card = await show();
  expect(
    card.getByText(
      fill(copy.todayNextChange, { date: describeDob('2027-02-11'), planet: 'Mercury' }),
    ),
  ).toBeTruthy();
});

it('says nothing about strength when no chart was saved', async () => {
  const card = await openWorking(await show({ dignity: null }));
  expect(card.getByText(PLANET.Saturn)).toBeTruthy();
  for (const sentence of Object.values(DIGNITY)) {
    expect(card.queryByText(sentence)).toBeNull();
  }
});

it('renders the card it always did when the server sent no dates', async () => {
  const card = await openWorking(await show({ nextChange: null }));
  expect(card.getByText('Saturn-Moon-Saturn')).toBeTruthy();
  expect(card.queryByText(new RegExp(copy.todayNextChange.split('{')[0].trim()))).toBeNull();
});

it('says nothing about the lord when the server sent no lord', async () => {
  const card = await show({ lord: null, dignity: null, nextChange: null });
  expect(card.getByText('Saturn-Moon-Saturn')).toBeTruthy();
  expect(card.queryByText(PLANET.Saturn)).toBeNull();
});

it('leads with the chapter in plain words and the term beneath', async () => {
  const card = await show();

  const line = card.getByText(fill(copy.todayChapterLine, { planet: 'Saturn' }));
  expect(line.props.accessibilityRole).toBe('header');
  expect(card.getByText('Mahadasha')).toBeTruthy();
});

it('keeps the working behind the tap, not on the surface', async () => {
  const card = await show();

  // The period string and what the chart says about its lord are the reasons
  // behind the chapter, not the claim a reader came for.
  expect(card.queryByText(BASE.period)).toBeNull();
  await fireEvent.press(card.getByTestId('dasha-why-control'));
  expect(card.getByText(BASE.period)).toBeTruthy();
});
