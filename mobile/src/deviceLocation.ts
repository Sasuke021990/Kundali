import * as Location from 'expo-location';

import type { LocationPort } from './screens/TodayScreen';

/**
 * The phone's own position. Kept out of the screen so the tests never load
 * the native module, and accuracy is asked for at `Low` — the nearest
 * kilometre, which is all sunrise and the daytime windows need.
 */
export const deviceLocation: LocationPort = {
  async request() {
    const permission = await Location.requestForegroundPermissionsAsync();
    return permission.granted ? 'granted' : 'denied';
  },
  async current() {
    const reading = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low });
    return { latitude: reading.coords.latitude, longitude: reading.coords.longitude };
  },
};
