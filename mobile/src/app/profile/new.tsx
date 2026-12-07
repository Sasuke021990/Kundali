import { router } from 'expo-router';

import { ProfileFormScreen } from '../../screens/ProfileFormScreen';

export default function NewProfileRoute() {
  return <ProfileFormScreen onDone={() => router.back()} />;
}
