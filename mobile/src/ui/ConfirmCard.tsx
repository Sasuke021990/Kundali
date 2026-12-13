import { StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import { describeDob, describeTime, formatOffset } from '../domain/time';
import type { ConfirmedPlace } from '../store/store';
import { space } from '../theme/tokens';
import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

export interface ConfirmCardProps {
  name: string;
  dob: string;
  tob: string;
  place: ConfirmedPlace;
  /** What the server used; null only if it did not say. */
  offsetMinutes: number | null;
  busy: boolean;
  onSave(): void;
  onBack(): void;
}

/** The last look before anything is saved, in the server's own reading. */
export function ConfirmCard({
  name,
  dob,
  tob,
  place,
  offsetMinutes,
  busy,
  onSave,
  onBack,
}: ConfirmCardProps) {
  return (
    <Card>
      <Text variant="title" accessibilityRole="header">
        {copy.profileCheck}
      </Text>
      <Line label={copy.profileName} value={name} />
      <Line label={copy.profileDob} value={describeDob(dob)} />
      <Line label={copy.profileTob} value={describeTime(tob)} />
      <Line label={copy.profilePlace} value={place.name} />
      <Line label={copy.profileZone} value={place.timezone} />
      {offsetMinutes === null ? null : (
        <Line label={copy.profileOffset} value={formatOffset(offsetMinutes)} />
      )}
      <View style={styles.actions}>
        <Button title={copy.profileSave} onPress={onSave} disabled={busy} />
        <Button title={copy.profileBack} variant="quiet" onPress={onBack} disabled={busy} />
      </View>
    </Card>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <Text variant="label" tone="muted">
        {label}
      </Text>
      <Text>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { gap: 2 },
  actions: { gap: space.sm, marginTop: space.sm },
});
