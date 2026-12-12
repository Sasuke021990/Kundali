import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { CompatibilityResult } from '../api/client';
import { copy } from '../copy';
import { loadMatch } from '../domain/match';
import { useSelectedProfile, useServices } from '../services';
import type { Profile } from '../store/store';
import { space } from '../theme/tokens';
import { KootaList } from '../ui/KootaList';
import { ManglikCard } from '../ui/ManglikCard';
import { MatchScore } from '../ui/MatchScore';
import { RolePicker } from '../ui/RolePicker';
import { Text } from '../ui/Text';

/**
 * Two births in named roles, and the eight measures between them.
 *
 * The roles are chosen here rather than taken from the session's own profile,
 * and they are part of the question: `compatibility.py:374` says varna and gana
 * are not symmetric, so the same two people the other way round are a different
 * answer. Swapping them therefore fetches again rather than reusing what is on
 * the phone.
 *
 * Nothing is fetched until both roles are set, and the same birth in both is
 * refused before any call - a chart scored against itself compares six of the
 * eight measures with themselves.
 */
export function MatchScreen() {
  const { api, store } = useServices();
  const { profiles } = useSelectedProfile();
  const [groom, setGroom] = useState<Profile | null>(null);
  const [bride, setBride] = useState<Profile | null>(null);
  // Three states, as the Future tab's: `null` cannot tell "still fetching"
  // from "not on the phone", and a reader on a slow connection would be told
  // nothing was cached while the call was still in flight.
  const [result, setResult] = useState<CompatibilityResult | 'loading' | null>(null);

  const sameBirth = groom !== null && bride !== null && groom.id === bride.id;
  const ready = groom !== null && bride !== null && !sameBirth;

  useEffect(() => {
    if (!ready) {
      setResult(null);
      return;
    }
    let live = true;
    setResult('loading');
    void loadMatch({ api, store }, groom, bride).then((answer) => {
      if (live) setResult(answer);
    });
    return () => {
      live = false;
    };
  }, [api, store, ready, groom, bride]);

  if (profiles.length === 0) return <Text>{copy.matchNoProfile}</Text>;
  if (profiles.length === 1) return <Text>{copy.matchNeedsTwo}</Text>;

  return (
    <View style={styles.page}>
      <View style={styles.roles}>
        <RolePicker
          testID="role-groom"
          label={copy.matchGroomRole}
          profiles={profiles}
          chosen={groom}
          onChoose={setGroom}
        />
        <RolePicker
          testID="role-bride"
          label={copy.matchBrideRole}
          profiles={profiles}
          chosen={bride}
          onChoose={setBride}
        />
      </View>
      {sameBirth ? <Text>{copy.matchSameProfile}</Text> : null}
      {!ready && !sameBirth ? <Text tone="muted">{copy.matchPickBoth}</Text> : null}
      {result === 'loading' ? <Text>{copy.matchLoading}</Text> : null}
      {ready && result === null ? <Text>{copy.matchNothingYet}</Text> : null}
      {ready && result !== null && result !== 'loading' ? (
        <>
          <MatchScore result={result} groomName={groom.name} brideName={bride.name} />
          <KootaList breakdown={result.ashtakoota_breakdown} />
          <ManglikCard
            analysis={result.manglik_analysis}
            groomName={groom.name}
            brideName={bride.name}
          />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { gap: space.lg },
  roles: { flexDirection: 'row', gap: space.lg },
});
