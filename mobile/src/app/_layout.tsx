import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppServices } from '../services';
import { ThemeProvider } from '../theme/ThemeProvider';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar style="auto" />
        <AppServices>
          <Stack screenOptions={{ headerShown: false }} />
        </AppServices>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
