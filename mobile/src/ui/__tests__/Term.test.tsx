import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { GLOSSARY, type GlossaryKey } from '../../copy/glossary';
import { MIN_TAP } from '../../theme/tokens';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { Term } from '../Term';

const show = (ui: React.ReactElement) => render(<ThemeProvider>{ui}</ThemeProvider>);

it('tapping a term shows what it is and why it is here', async () => {
  await show(<Term name="tithi">Tithi</Term>);
  await fireEvent.press(screen.getByText('Tithi'));
  expect(screen.getByText(GLOSSARY.tithi.what)).toBeTruthy();
  expect(screen.getByText(GLOSSARY.tithi.why)).toBeTruthy();
});

it('says nothing until it is tapped', async () => {
  await show(<Term name="tithi">Tithi</Term>);
  expect(screen.queryByText(GLOSSARY.tithi.what)).toBeNull();
});

it('closes again', async () => {
  await show(<Term name="dasha">Dasha</Term>);
  await fireEvent.press(screen.getByText('Dasha'));
  expect(screen.getByText(GLOSSARY.dasha.what)).toBeTruthy();
  await fireEvent.press(screen.getByText(/close/i));
  expect(screen.queryByText(GLOSSARY.dasha.what)).toBeNull();
});

it('is a 44-point tap target', async () => {
  await show(<Term name="bindu">Bindu</Term>);
  const target = screen.getByRole('button');
  const style = Array.isArray(target.props.style)
    ? Object.assign({}, ...target.props.style.filter(Boolean))
    : target.props.style;
  expect(style.minHeight).toBeGreaterThanOrEqual(MIN_TAP);
});

it('tells a screen reader the word can be explained', async () => {
  await show(<Term name="bindu">Bindu</Term>);
  expect(screen.getByRole('button').props.accessibilityHint).toBeTruthy();
});

describe('the glossary itself', () => {
  const entries = Object.entries(GLOSSARY) as [GlossaryKey, { what: string; why: string }][];

  it('has both halves filled for every entry', () => {
    const thin = entries.filter(
      ([, entry]) => entry.what.trim().length === 0 || entry.why.trim().length === 0,
    );
    expect(thin).toEqual([]);
  });

  it('writes both halves as whole sentences', () => {
    const unfinished = entries.filter(
      ([, entry]) => !/[.!?]$/.test(entry.what.trim()) || !/[.!?]$/.test(entry.why.trim()),
    );
    expect(unfinished).toEqual([]);
  });

  it('leaves no placeholder unfilled', () => {
    const unfilled = entries.filter(
      ([, entry]) => entry.what.includes('{') || entry.why.includes('{'),
    );
    expect(unfilled).toEqual([]);
  });

  it('covers every term the app renders', () => {
    // The list the spec bounds this by. A term the app shows with no entry
    // here would be a word with no way to find out what it means.
    const required: GlossaryKey[] = [
      'tithi',
      'nakshatra',
      'yoga',
      'karana',
      'dasha',
      'mahadasha',
      'antardasha',
      'pratyantardasha',
      'bindu',
      'benchmark',
      'exalted',
      'ownSign',
      'debilitated',
      'combust',
      'retrograde',
      'vargottama',
      'lagna',
      'house',
      'aspect',
      'rahuKaalam',
      'gulikaKaalam',
      'yamaganda',
      'chandrashtama',
      'taraBala',
      'sadeSati',
      'ashtamaShani',
      'kantakaShani',
      'navamsha',
      'd1',
      'd9',
      'ayanamsa',
      'pada',
      'solarDay',
      'dayLord',
      'rikta',
      'bhadra',
      'sunrise',
      'sunset',
    ];
    expect(required.filter((key) => !(key in GLOSSARY))).toEqual([]);
  });
});

it('offers the open sheet one control, not three', async () => {
  // The backdrop and the sheet are both Pressables: one closes the modal, the
  // other only swallows a tap so the sheet itself does not. Neither is a
  // control a reader should meet, and neither says anything when focused.
  await show(<Term name="tithi">Tithi</Term>);
  await fireEvent.press(screen.getByText('Tithi'));
  const buttons = screen.getAllByRole('button');
  expect(buttons).toHaveLength(1);
  expect(screen.getByRole('header', { name: 'Tithi' })).toBeTruthy();
});
