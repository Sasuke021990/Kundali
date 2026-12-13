import { Redirect, Tabs } from 'expo-router';

import { useProfilesLoaded, useSelectedProfile } from '../../services';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * Five tabs, in the order the design sets: Today, Reading, Chart, Future,
 * Match - and nothing at all until one birth is saved.
 *
 * Profiles is not among them. Switching person is what a reader does often,
 * and the name at the top of every screen already does it; managing profiles
 * is rare, and the slot it held in the bar now belongs to the reading.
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
export default function TabsLayout() {
  const { palette } = useTheme();
  const { profiles } = useSelectedProfile();
  const loaded = useProfilesLoaded();

  if (loaded && profiles.length === 0) return <Redirect href="/profile/new" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: { backgroundColor: palette.surface, borderTopColor: palette.border },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today' }} />
      <Tabs.Screen name="reading" options={{ title: 'Reading' }} />
      <Tabs.Screen name="chart" options={{ title: 'Chart' }} />
      <Tabs.Screen name="future" options={{ title: 'Future' }} />
      <Tabs.Screen name="match" options={{ title: 'Match' }} />
    </Tabs>
  );
}
