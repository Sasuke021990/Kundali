import { router } from 'expo-router';

import { ChartScreen } from '../../screens/ChartScreen';

export default function ChartTab() {
  return <ChartScreen onAdd={() => router.push('/profile/new')} />;
}
