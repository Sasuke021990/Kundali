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
  /** The way back. This screen is pushed, and the root stack shows no header. */
  onDone(): void;
}

/**
 * Add, edit, delete, and mark which profile is the reader's own.
 *
 * Reached from the name at the top of any screen rather than from the tab bar,
 * which means it is pushed onto a stack whose header is hidden - so like the
 * form, it carries its own way out rather than relying on one.
 */
export function ProfilesScreen({ onAdd, onEdit, onDone }: ProfilesScreenProps) {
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
    // Every card that says "your" reads this from the provider.
    await reload();
    await readDefault();
  }

  // One profile is the reader's own: the one every tab opens on. Everyone
  // else is somebody they keep a chart for, and the two read differently
  // enough that a heading apiece is clearer than a marker on one row.
  const mine = profiles.filter((profile) => profile.id === defaultId);
  const others = profiles.filter((profile) => profile.id !== defaultId);

  const asRow = (profile: Profile) => (
    <Row
      key={profile.id}
      profile={profile}
      isMine={profile.id === defaultId}
      confirming={confirming === profile.id}
      onEdit={() => onEdit(profile.id)}
      onAskDelete={() => setConfirming(profile.id)}
      onKeep={() => setConfirming(null)}
      onDelete={() => void remove(profile.id)}
      onMakeMine={() => void makeDefault(profile.id)}
    />
  );

  return (
    <Screen title="Profiles">
      {profiles.length === 0 ? <Text tone="muted">{copy.profileNone}</Text> : null}
      {mine.length > 0 ? (
        <Text variant="label" tone="muted" accessibilityRole="header">
          {copy.profileMine}
        </Text>
      ) : null}
      {mine.map(asRow)}
      {others.length > 0 ? (
        <Text variant="label" tone="muted" accessibilityRole="header">
          {copy.profileOthers}
        </Text>
      ) : null}
      {others.map(asRow)}
      <Button title={copy.profileAdd} onPress={onAdd} />
      <Button title={copy.profileDone} variant="secondary" onPress={onDone} />
    </Screen>
  );
}

interface RowProps {
  profile: Profile;
  isMine: boolean;
  confirming: boolean;
  onEdit(): void;
  onAskDelete(): void;
  onKeep(): void;
  onDelete(): void;
  onMakeMine(): void;
}

function Row({
  profile,
  isMine,
  confirming,
  onEdit,
  onAskDelete,
  onKeep,
  onDelete,
  onMakeMine,
}: RowProps) {
  return (
    <Card testID={`profile-${profile.id}`}>
      <View style={styles.heading}>
        <Text variant="title">{profile.name}</Text>
        {isMine ? (
          <Text variant="label" tone="accent">
            {copy.profileIsMine}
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
          {isMine ? null : (
            <Button title={copy.profileMakeMine} variant="quiet" onPress={onMakeMine} />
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
