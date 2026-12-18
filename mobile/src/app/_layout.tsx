import { NunitoSans_400Regular, NunitoSans_600SemiBold, NunitoSans_700Bold } from '@expo-google-fonts/nunito-sans';
import { VarelaRound_400Regular } from '@expo-google-fonts/varela-round';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppServices } from '../services';
import { ThemeProvider } from '../theme/ThemeProvider';

// Held until the fonts are in, so no screen is drawn in the system font first.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, failed] = useFonts({
    VarelaRound_400Regular,
    NunitoSans_400Regular,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
  });
  const ready = loaded || failed !== null;
  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);
  // A font that fails to load falls back to the system one; the app still opens.
  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StatusBar style="dark" />
        <AppServices>
          <Stack screenOptions={{ headerShown: false }} />
        </AppServices>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
