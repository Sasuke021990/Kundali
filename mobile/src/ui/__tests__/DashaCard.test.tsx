import { render, screen, within } from '@testing-library/react-native';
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

it('says what the chapter is about', async () => {
  const card = await show();
  expect(card.getByText(PLANET.Saturn)).toBeTruthy();
});

it('says whether the lord is strong in this chart', async () => {
  const card = await show();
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
  const card = await show({ dignity: null });
  expect(card.getByText(PLANET.Saturn)).toBeTruthy();
  for (const sentence of Object.values(DIGNITY)) {
    expect(card.queryByText(sentence)).toBeNull();
  }
});

it('renders the card it always did when the server sent no dates', async () => {
  const card = await show({ nextChange: null });
  expect(card.getByText('Saturn-Moon-Saturn')).toBeTruthy();
  expect(card.queryByText(new RegExp(copy.todayNextChange.split('{')[0].trim()))).toBeNull();
});

it('says nothing about the lord when the server sent no lord', async () => {
  const card = await show({ lord: null, dignity: null, nextChange: null });
  expect(card.getByText('Saturn-Moon-Saturn')).toBeTruthy();
  expect(card.queryByText(PLANET.Saturn)).toBeNull();
});
