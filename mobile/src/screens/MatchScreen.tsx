import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { copy, fill } from '../copy';
import { loadMatch, type MatchOutcome } from '../domain/match';
import { useSelectedProfile, useServices } from '../services';
import type { Profile } from '../store/store';
import { radius, space } from '../theme/tokens';
import { Illustration } from '../ui/Illustration';
import { ManglikCard } from '../ui/ManglikCard';
import { MatchScore } from '../ui/MatchScore';
import { RolePicker } from '../ui/RolePicker';
import { Button } from '../ui/Button';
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
  // The outcome says why there is no score, not merely that there is none:
  // a chart that is not on the phone needs that profile opened, where waiting
  // for a connection never helps. 'loading' is the starting value rather than
  // null, because `ready` turns true one render before the effect runs, and a
  // null would commit one frame reading "the last attempt did not reach the
  // server" before the call had even been made.
  const [outcome, setOutcome] = useState<MatchOutcome | 'loading'>('loading');
  // Counts taps on Refresh: the tab stays mounted, so nothing else would compare again.
  const [attempt, setAttempt] = useState(0);

  // With exactly one man and one woman saved, the roles are plain: fill them
  // in, once, before the reader has chosen anyone. Either can still be changed.
  useEffect(() => {
    if (groom || bride) return;
    const men = profiles.filter((person) => person.sex === 'male');
    const women = profiles.filter((person) => person.sex === 'female');
    if (men.length !== 1 || women.length !== 1) return;
    setGroom(men[0]);
    setBride(women[0]);
  }, [profiles, groom, bride]);

  const sameBirth = groom !== null && bride !== null && groom.id === bride.id;
  const ready = groom !== null && bride !== null && !sameBirth;

  useEffect(() => {
    if (!ready) {
      setOutcome('loading');
      return;
    }
    let live = true;
    setOutcome('loading');
    void loadMatch({ api, store }, groom, bride).then((answer) => {
      if (live) setOutcome(answer);
    });
    return () => {
      live = false;
    };
  }, [api, store, ready, groom, bride, attempt]);

  if (profiles.length === 0) return <Text>{copy.matchNoProfile}</Text>;
  if (profiles.length === 1) return <Text>{copy.matchNeedsTwo}</Text>;

  return (
    <View style={styles.page}>
      <Illustration name="match" aspect={1344 / 928} style={styles.picture} />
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
      {ready ? <Outcome
          outcome={outcome}
          groom={groom}
          bride={bride}
          onRefresh={() => setAttempt((count) => count + 1)}
        /> : null}
    </View>
  );
}

/** What the app has for these two, or what it needs to get it. */
function Outcome({
  outcome,
  groom,
  bride,
  onRefresh,
}: {
  outcome: MatchOutcome | 'loading';
  groom: Profile;
  bride: Profile;
  onRefresh(): void;
}) {
  if (outcome === 'loading') return <Text>{copy.matchLoading}</Text>;
  switch (outcome.kind) {
    case 'same-birth':
      return <Text>{copy.matchSameProfile}</Text>;
    case 'no-chart':
      return <Text>{fill(copy.matchNoChart, { name: outcome.name })}</Text>;
    case 'offline':
      return (
        <>
          <Text>{copy.matchNothingYet}</Text>
          <Button title={copy.refresh} variant="secondary" onPress={onRefresh} />
        </>
      );
    case 'ok':
      return (
        <>
          <MatchScore result={outcome.result} groomName={groom.name} brideName={bride.name} />
          <ManglikCard
            analysis={outcome.result.manglik_analysis}
            groomName={groom.name}
            brideName={bride.name}
          />
        </>
      );
  }
}

const styles = StyleSheet.create({
  page: { gap: space.lg },
  roles: { flexDirection: 'row', gap: space.lg },
  picture: { borderRadius: radius.md },
});
