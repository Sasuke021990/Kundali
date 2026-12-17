import { render, screen, within } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

// The tab bar draws a missing-glyph box for any tab with no icon, which is what
// the reader saw on all five. Tabs is stood in for so each screen's options can
// be read directly: what is under test is what the layout hands the bar.
jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as typeof import('react');
  const { Text, View } = jest.requireActual('react-native');
  type MockOptions = {
    title?: string;
    tabBarIcon?: (props: {
      focused: boolean;
      color: string;
      size: number;
    }) => React.ReactNode;
  };
  const Tabs = ({ children }: { children?: React.ReactNode }) =>
    React.createElement(React.Fragment, null, children);
  (
    Tabs as unknown as {
      Screen: (p: { options?: MockOptions }) => React.ReactElement;
    }
  ).Screen = ({ options }) =>
    React.createElement(
      View,
      null,
      React.createElement(Text, null, options?.title),
      ...[true, false].map((focused) =>
        React.createElement(
          View,
          {
            key: String(focused),
            testID: `tab-${options?.title}-${focused ? 'on' : 'off'}`,
          },
          options?.tabBarIcon?.({ focused, color: '#123456', size: 24 }) ??
            null,
        ),
      ),
    );
  return { Tabs, Redirect: () => null };
});

jest.mock('../../services', () => ({
  useProfilesLoaded: () => true,
  useSelectedProfile: () => ({ profiles: [{ id: 'asha' }] }),
}));

// eslint-disable-next-line import/first
import TabsLayout from '../../app/(tabs)/_layout';
// eslint-disable-next-line import/first
import { ThemeProvider } from '../../theme/ThemeProvider';

const TABS = ['Today', 'Reading', 'Chart', 'Future', 'Match'];

/** The icon in one tab's slot: its name and what it was drawn with, or null. */
function icon(title: string, state: 'on' | 'off') {
  const [drawn] = within(
    screen.getByTestId(`tab-${title}-${state}`),
  ).queryAllByTestId(/^tab-icon-/);
  if (!drawn) return null;
  return {
    name: String(drawn.props.testID).replace(/^tab-icon-/, ''),
    color: StyleSheet.flatten(drawn.props.style)?.color,
    size: StyleSheet.flatten(drawn.props.style)?.fontSize,
    accessible: drawn.props.accessible,
    importantForAccessibility: drawn.props.importantForAccessibility,
  };
}

beforeEach(async () => {
  await render(
    <ThemeProvider>
      <TabsLayout />
    </ThemeProvider>,
  );
});

it.each(TABS)('gives %s an icon', (title) => {
  expect(icon(title, 'off')).not.toBeNull();
});

it('gives no two tabs the same icon', () => {
  const names = TABS.map((title) => icon(title, 'off')?.name);
  expect(new Set(names).size).toBe(TABS.length);
});

it.each(TABS)('fills the %s icon when its tab is the one open', (title) => {
  expect(icon(title, 'on')?.name).toBe(
    `${icon(title, 'off')?.name}`.replace(/-outline$/, ''),
  );
  expect(icon(title, 'off')?.name).toMatch(/-outline$/);
});

it.each(TABS)(
  'draws the %s icon in the bar’s colour and size, hidden from a screen reader',
  (title) => {
    // The tab's name is what is read out; the picture adds nothing to hear.
    expect(icon(title, 'off')).toMatchObject({
      color: '#123456',
      size: 24,
      accessible: false,
      importantForAccessibility: 'no',
    });
  },
);
