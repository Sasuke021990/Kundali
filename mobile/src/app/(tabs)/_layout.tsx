import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { useProfilesLoaded, useSelectedProfile } from '../../services';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * Five tabs, in the order the design sets: Today, Life, Chart, Future,
 * Match - and nothing at all until one birth is saved.
 *
 * Profiles is not among them. Switching person is what a reader does often,
 * and the name at the top of every screen already does it; managing profiles
 * is rare, and the slot it held in the bar now belongs to Life. Its route
 * keeps the name reading, so a link or saved state from before still lands.
 *
 * Every tab reads a chart, so with nothing on the phone all five show the
 * same sentence asking for a profile. The form is where the reader has to end
 * up, so they are sent there instead of being given five tabs that cannot
 * answer - on a first run and equally after the last profile is deleted,
 * since the app can do nothing either way. The tabs keep their own empty
 * sentences for the moment between a deletion and this redirect, and for any
 * screen reached outside the tabs.
 *
 * The redirect waits for the store: an empty list before it answers is not
 * the same as an empty list after, and acting on the first would throw a
 * reader with saved profiles at the form on every cold start.
 */
type IconName = ComponentProps<typeof Ionicons>['name'];

/**
 * Each tab's picture: the filled glyph while its tab is open, the outline
 * otherwise. Without one the bar draws a missing-glyph box in its place.
 */
const ICON = {
  index: 'sunny',
  reading: 'book',
  chart: 'grid',
  future: 'calendar',
  match: 'people',
} as const satisfies Record<string, IconName>;

/**
 * The icon for one tab, in the colour and size the bar asks for.
 *
 * It is decoration: the tab's title is what a screen reader says, so the glyph
 * is kept out of its way rather than read out as a stray character.
 */
function tabIcon(route: keyof typeof ICON) {
  return function TabIcon({
    focused,
    color,
    size,
  }: {
    focused: boolean;
    color: ColorValue;
    size: number;
  }) {
    const name: IconName = focused ? ICON[route] : `${ICON[route]}-outline`;
    return (
      <Ionicons
        name={name}
        // The bar hands over the tint it was given, which here is always a palette string.
        color={color as ComponentProps<typeof Ionicons>['color']}
        size={size}
        accessible={false}
        importantForAccessibility="no"
        testID={`tab-icon-${name}`}
      />
    );
  };
}

export default function TabsLayout() {
  const { palette, fonts } = useTheme();
  const { profiles } = useSelectedProfile();
  const loaded = useProfilesLoaded();

  if (loaded && profiles.length === 0) return <Redirect href="/profile/new" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: { backgroundColor: palette.background, borderTopColor: palette.border },
        tabBarLabelStyle: { fontFamily: fonts.semibold },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: tabIcon('index') }} />
      <Tabs.Screen name="reading" options={{ title: 'Life', tabBarIcon: tabIcon('reading') }} />
      <Tabs.Screen name="chart" options={{ title: 'Chart', tabBarIcon: tabIcon('chart') }} />
      <Tabs.Screen name="future" options={{ title: 'Future', tabBarIcon: tabIcon('future') }} />
      <Tabs.Screen name="match" options={{ title: 'Match', tabBarIcon: tabIcon('match') }} />
    </Tabs>
  );
}
