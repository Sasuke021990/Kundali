import { StyleSheet } from 'react-native';

import { copy, fill } from '../copy';
import { useSelectedProfile, useServices } from '../services';
import type { Profile } from '../store/store';
import { space } from '../theme/tokens';
import { SexPills } from './SexPills';
import { Text } from './Text';
import { Tile } from './Tile';

/**
 * Asks once for the sex of a profile saved before the form asked it, so the
 * pictures can follow it. Shows nothing for a profile that has one.
 */
export function SexQuestion({ profile }: { profile: Profile | null }) {
  const { store } = useServices();
  const { reload } = useSelectedProfile();
  if (!profile || profile.sex) return null;
  return (
    <Tile tone="peach" testID="sex-question" style={styles.card}>
      <Text variant="title" accessibilityRole="header">
        {fill(copy.sexQuestion, { name: profile.name })}
      </Text>
      <Text tone="muted">{copy.sexQuestionWhy}</Text>
      <SexPills
        value={null}
        onChoose={(sex) => {
          void store.setProfileSex(profile.id, sex).then(reload);
        }}
      />
    </Tile>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm },
});
