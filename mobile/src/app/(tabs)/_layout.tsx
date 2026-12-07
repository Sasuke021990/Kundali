import { Tabs } from 'expo-router';

import { useTheme } from '../../theme/ThemeProvider';

/** Five tabs, in the order the design sets: Today, Chart, Future, Match, Profiles. */
export default function TabsLayout() {
  const { palette } = useTheme();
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
      <Tabs.Screen name="chart" options={{ title: 'Chart' }} />
      <Tabs.Screen name="future" options={{ title: 'Future' }} />
      <Tabs.Screen name="match" options={{ title: 'Match' }} />
      <Tabs.Screen name="profiles" options={{ title: 'Profiles' }} />
    </Tabs>
  );
}
