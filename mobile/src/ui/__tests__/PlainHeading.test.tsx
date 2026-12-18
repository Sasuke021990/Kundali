import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { ThemeProvider } from '../../theme/ThemeProvider';
import { PlainHeading } from '../PlainHeading';

const show = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

it('renders the line as a heading and the term beneath it', async () => {
  await show(<PlainHeading line="Your Shani chapter runs to April 2034" term="mahadasha" />);
  expect(screen.getByText('Your Shani chapter runs to April 2034').props.accessibilityRole).toBe(
    'header',
  );
  expect(screen.getByText('Mahadasha')).toBeTruthy();
});

it('renders the line alone when no term is given', async () => {
  await show(<PlainHeading line="A good day" />);
  expect(screen.getByText('A good day')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

it('reads a two-word term out of its key', async () => {
  await show(<PlainHeading line="14 to 16 January look harder going" term="taraBala" />);
  expect(screen.getByText('Tara Bala')).toBeTruthy();
});

it('prefers the word a caller gives over the one it would derive', async () => {
  await show(<PlainHeading line="Shani is crossing your Chandra sign" term="sadeSati" termWord="Sade Sati, peak phase" />);
  expect(screen.getByText('Sade Sati, peak phase')).toBeTruthy();
  expect(screen.queryByText('Sade Sati')).toBeNull();
});

it('keeps the heading and the term as siblings, never one inside the other', async () => {
  await show(<PlainHeading line="Mostly good for money." term="mahadasha" />);
  const heading = screen.getByText('Mostly good for money.');
  expect(JSON.stringify(heading.props.children)).not.toContain('Mahadasha');
});

it('can be found by a testID, for cards whose tests name their heading', async () => {
  await show(<PlainHeading line="A good day" testID="day-band-word" />);

  expect(screen.getByTestId('day-band-word')).toHaveTextContent('A good day');
});

describe('a card that also says which section it is', () => {
  it('makes the name the heading, and leaves the claim as text', async () => {
    await show(<PlainHeading name="Today’s verdict" line="A good day" />);
    expect(screen.getByRole('header', { name: 'Today’s verdict' })).toBeTruthy();
    expect(screen.queryByRole('header', { name: 'A good day' })).toBeNull();
    expect(screen.getByText('A good day')).toBeTruthy();
  });

  it('sets the name at the left, as the restyle asks', async () => {
    await show(<PlainHeading name="Today’s verdict" line="A good day" />);
    expect(
      StyleSheet.flatten(screen.getByText('Today’s verdict').props.style).textAlign,
    ).not.toBe('center');
    expect(
      StyleSheet.flatten(screen.getByText('A good day').props.style).textAlign,
    ).toBeUndefined();
  });

  it('can stand alone, for a card whose rows are the claim', async () => {
    await show(<PlainHeading name="Windows to avoid" />);
    expect(screen.getAllByRole('header')).toHaveLength(1);
  });

  it('leaves a card with no name led by its claim', async () => {
    await show(<PlainHeading line="A good day" />);
    expect(screen.getByRole('header', { name: 'A good day' })).toBeTruthy();
  });
});
