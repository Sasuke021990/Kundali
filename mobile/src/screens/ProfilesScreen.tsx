import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { copy } from '../copy';
import { describeDob, describeTime } from '../domain/time';
import { useSelectedProfile, useServices } from '../services';
import type { Profile } from '../store/store';
import { space } from '../theme/tokens';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Notice } from '../ui/Notice';
import { Screen } from '../ui/Screen';
import { Text } from '../ui/Text';

export interface ProfilesScreenProps {
  onAdd(): void;
  onEdit(id: string): void;
}

export function ProfilesScreen({ onAdd, onEdit }: ProfilesScreenProps) {
  const { store } = useServices();
  const { profiles, reload } = useSelectedProfile();
  const [defaultId, setDefaultId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);

  const readDefault = useCallback(async () => {
    setDefaultId(await store.getDefaultProfileId());
  }, [store]);

  useEffect(() => {
    void readDefault();
  }, [readDefault, profiles]);

  async function remove(id: string) {
    await store.deleteProfile(id);
    await reload();
    await readDefault();
    setConfirming(null);
  }

  async function makeDefault(id: string) {
    await store.setDefaultProfile(id);
    await readDefault();
  }

  return (
    <Screen title="Profiles">
      {profiles.length === 0 ? <Text tone="muted">{copy.profileNone}</Text> : null}
      {profiles.map((profile) => (
        <Row
          key={profile.id}
          profile={profile}
          isDefault={profile.id === defaultId}
          confirming={confirming === profile.id}
          onEdit={() => onEdit(profile.id)}
          onAskDelete={() => setConfirming(profile.id)}
          onKeep={() => setConfirming(null)}
          onDelete={() => void remove(profile.id)}
          onMakeDefault={() => void makeDefault(profile.id)}
        />
      ))}
      <Button title={copy.profileAdd} onPress={onAdd} />
    </Screen>
  );
}

interface RowProps {
  profile: Profile;
  isDefault: boolean;
  confirming: boolean;
  onEdit(): void;
  onAskDelete(): void;
  onKeep(): void;
  onDelete(): void;
  onMakeDefault(): void;
}

function Row({
  profile,
  isDefault,
  confirming,
  onEdit,
  onAskDelete,
  onKeep,
  onDelete,
  onMakeDefault,
}: RowProps) {
  return (
    <Card testID={`profile-${profile.id}`}>
      <View style={styles.heading}>
        <Text variant="title">{profile.name}</Text>
        {isDefault ? (
          <Text variant="label" tone="accent">
            {copy.profileDefault}
          </Text>
        ) : null}
      </View>
      <Text tone="muted">{`${describeDob(profile.dob)}, ${describeTime(profile.tob)}`}</Text>
      <Text tone="muted">{profile.place.name}</Text>
      {confirming ? (
        <View style={styles.actions}>
          <Notice kind="warning" message={copy.profileDeleteAsk} />
          <Button title={copy.profileDeleteYes} onPress={onDelete} />
          <Button title={copy.profileDeleteNo} variant="secondary" onPress={onKeep} />
        </View>
      ) : (
        <View style={styles.actions}>
          <Button title={copy.profileEdit} variant="secondary" onPress={onEdit} />
          {isDefault ? null : (
            <Button title={copy.profileMakeDefault} variant="quiet" onPress={onMakeDefault} />
          )}
          <Button title={copy.profileDelete} variant="quiet" onPress={onAskDelete} />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  actions: { gap: space.sm, marginTop: space.sm },
});
