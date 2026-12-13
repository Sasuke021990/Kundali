import { router } from 'expo-router';

import { leaveForm } from '../../leaveForm';
import { ProfileFormScreen } from '../../screens/ProfileFormScreen';

export default function NewProfileRoute() {
  return <ProfileFormScreen onDone={() => leaveForm(router)} />;
}
