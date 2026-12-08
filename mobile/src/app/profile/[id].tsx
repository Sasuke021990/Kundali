import { router, useLocalSearchParams } from 'expo-router';

import { ProfileFormScreen } from '../../screens/ProfileFormScreen';

export default function EditProfileRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProfileFormScreen profileId={id} onDone={() => router.back()} />;
}
