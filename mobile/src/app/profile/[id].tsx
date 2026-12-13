import { router, useLocalSearchParams } from 'expo-router';

import { leaveForm } from '../../leaveForm';
import { ProfileFormScreen } from '../../screens/ProfileFormScreen';

export default function EditProfileRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ProfileFormScreen profileId={id} onDone={() => leaveForm(router)} />;
}
