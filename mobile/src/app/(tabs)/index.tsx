import { router } from 'expo-router';

import { deviceLocation } from '../../deviceLocation';
import { TodayScreen } from '../../screens/TodayScreen';

export default function TodayTab() {
  return <TodayScreen locationPort={deviceLocation} onAdd={() => router.push('/profile/new')} />;
}
