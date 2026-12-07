import { router } from 'expo-router';

import { ProfilesScreen } from '../../screens/ProfilesScreen';

export default function ProfilesTab() {
  return (
    <ProfilesScreen
      onAdd={() => router.push('/profile/new')}
      onEdit={(id) => router.push(`/profile/${id}`)}
    />
  );
}
