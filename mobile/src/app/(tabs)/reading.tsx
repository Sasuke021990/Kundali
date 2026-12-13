import { router } from 'expo-router';

import { ReadingScreen } from '../../screens/ReadingScreen';

export default function ReadingTab() {
  return <ReadingScreen onAdd={() => router.push('/profile/new')} />;
}
