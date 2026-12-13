import { router } from 'expo-router';

import { leaveForm } from '../leaveForm';
import { ProfilesScreen } from '../screens/ProfilesScreen';

export default function ProfilesRoute() {
  return (
    <ProfilesScreen
      onAdd={() => router.push('/profile/new')}
      onEdit={(id) => router.push(`/profile/${id}`)}
      onDone={() => leaveForm(router)}
    />
  );
}
