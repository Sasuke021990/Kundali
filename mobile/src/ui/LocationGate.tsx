import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import { useServices } from '../services';
import { space } from '../theme/tokens';
import { Button } from './Button';
import { PrivacyNotice } from './PrivacyNotice';
import { Text } from './Text';

export interface LocationGateProps {
  onUseLocation(): void;
  onChoosePlace(): void;
}

const PRIVACY_SEEN = 'privacy_seen';

/**
 * First launch: what the app is, why it wants the place, and what leaves the
 * phone — all said before the system asks for anything.
 */
export function LocationGate({ onUseLocation, onChoosePlace }: LocationGateProps) {
  const { store } = useServices();
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    void store.getMeta(PRIVACY_SEEN).then((seen) => {
      if (seen === '1') setAccepted(true);
    });
  }, [store]);

  return (
    <View style={styles.page}>
      <Text variant="title">{copy.tagline}</Text>
      <Text tone="muted">{copy.locationWhy}</Text>
      {accepted ? (
        <View style={styles.choices}>
          <Button title={copy.todayUseLocation} onPress={onUseLocation} />
          <Button title={copy.todayChoosePlace} variant="secondary" onPress={onChoosePlace} />
        </View>
      ) : (
        <PrivacyNotice onAccept={() => setAccepted(true)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.lg },
  choices: { gap: space.sm },
});
