import { copy } from '../copy';
import { useServices } from '../services';
import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

export interface PrivacyNoticeProps {
  onAccept(): void;
}

/** Shown once, before the app sends anything about a person to the server. */
export function PrivacyNotice({ onAccept }: PrivacyNoticeProps) {
  const { store } = useServices();
  return (
    <Card>
      <Text variant="title" accessibilityRole="header">
        {copy.appName}
      </Text>
      <Text>{copy.disclaimer}</Text>
      <Text>{copy.privacyNotice}</Text>
      <Button
        title={copy.privacyAccept}
        onPress={() => {
          void store.setMeta('privacy_seen', '1').then(onAccept);
        }}
      />
    </Card>
  );
}
