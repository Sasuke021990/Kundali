import { act, fireEvent, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { copy } from '../../copy';
import { ChartScreen } from '../../screens/ChartScreen';
import type { Profile, Store } from '../../store/store';
import {
  CHART,
  freshStore,
  HUBLI_PLACE,
  renderScreen,
  screenApi,
  VERSIONS,
} from '../../screens/__tests__/harness';

let store: Store & { close(): void };

const ASHA: Profile = {
  id: 'asha',
  name: 'Asha',
  dob: '1990-04-02',
  tob: '06:30',
  place: HUBLI_PLACE,
  utcOffsetMinutes: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

/** An api that cannot reach the server, to prove the saved chart is enough. */
function offlineApi() {
  const api = screenApi([{ ok: false, failure: { kind: 'offline' } }]);
  return api;
}

beforeEach(async () => {
  store = await freshStore();
});

afterEach(() => {
  store.close();
});

async function withProfile() {
  await store.saveProfile(ASHA, CHART, VERSIONS);
}

it('asks for a profile before it can draw anything', async () => {
  const onAdd = jest.fn();
  await renderScreen(<ChartScreen onAdd={onAdd} />, screenApi(), store);

  await fireEvent.press(screen.getByRole('button', { name: copy.profileAdd }));

  expect(onAdd).toHaveBeenCalled();
});

it('draws the saved chart even when the server cannot be reached', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  expect(await screen.findByLabelText('House 1, Pisces, Sun')).toBeTruthy();
});

it('gives every house a tap target big enough to hit', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} size={320} />, offlineApi(), store);

  const tap = await screen.findByLabelText('House 1, Pisces, Sun');
  const style = StyleSheet.flatten(tap.props.style);
  expect(style.width).toBeGreaterThanOrEqual(44);
  expect(style.height).toBeGreaterThanOrEqual(44);
});

it('names the house, its sign and its grahas for a screen reader', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  expect(await screen.findByLabelText('House 11, Capricorn, Mars, Saturn, Rahu')).toBeTruthy();
  expect(screen.getByLabelText('House 3, Taurus, empty')).toBeTruthy();
});

it('lists a house in full when it is tapped', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  await fireEvent.press(await screen.findByLabelText('House 11, Capricorn, Mars, Saturn, Rahu'));

  const sheet = within(screen.getByTestId('house-sheet'));
  expect(sheet.getByText('Mars')).toBeTruthy();
  expect(sheet.getByText('Saturn')).toBeTruthy();
  expect(sheet.getByText('Rahu')).toBeTruthy();
});

it('remembers the chart style the reader chose', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Sun');

  expect(screen.getByTestId('north-chart')).toBeTruthy();

  await act(async () => {
    await fireEvent.press(screen.getByRole('button', { name: copy.chartSouth }));
  });

  expect(screen.getByTestId('south-chart')).toBeTruthy();
  expect(screen.queryByTestId('north-chart')).toBeNull();
  expect(await store.getMeta('chart_style')).toBe('south');
});

it('opens in the style that was saved last time', async () => {
  await withProfile();
  await store.setMeta('chart_style', 'south');

  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);

  expect(await screen.findByTestId('south-chart')).toBeTruthy();
});

it('lists all nine planets with where they stand', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Sun');

  const table = within(screen.getByTestId('planet-table'));
  for (const name of [
    'Sun',
    'Moon',
    'Mars',
    'Mercury',
    'Jupiter',
    'Venus',
    'Saturn',
    'Rahu',
    'Ketu',
  ]) {
    expect(table.getByText(name)).toBeTruthy();
  }
  expect(table.getByText('Pisces 18.31°')).toBeTruthy();
  expect(table.getByText('Revati, pada 1')).toBeTruthy();
  expect(table.getAllByText('House 1').length).toBeGreaterThan(0);
});

it('says in words which planets are backwards or burnt by the Sun', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Sun');

  const table = within(screen.getByTestId('planet-table'));
  expect(table.getAllByText(copy.chartRetrograde)).toHaveLength(2);
  expect(table.getAllByText(copy.chartCombust)).toHaveLength(1);
});

it('explains the short names used in the chart', async () => {
  await withProfile();
  await renderScreen(<ChartScreen onAdd={jest.fn()} />, offlineApi(), store);
  await screen.findByLabelText('House 1, Pisces, Sun');

  const key = within(screen.getByTestId('abbreviation-key'));
  expect(key.getByText('Su Sun')).toBeTruthy();
  expect(key.getByText('Ke Ketu')).toBeTruthy();
});
