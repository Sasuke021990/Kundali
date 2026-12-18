import * as Crypto from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { messageFor } from '../api/failures';
import { copy, fill } from '../copy';
import { previewChart, type BirthDraft, type Preview } from '../domain/birth';
import {
  describeDob,
  describeTime,
  formatOffset,
  timePickerValue,
  toDobText,
  toTobText,
} from '../domain/time';
import { PlacePicker } from '../places/PlacePicker';
import { useSelectedProfile, useServices } from '../services';
import type { ConfirmedPlace, Profile, Sex } from '../store/store';
import { MIN_TAP, radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { ConfirmCard } from '../ui/ConfirmCard';
import { DateTimeField } from '../ui/DateTimeField';
import { Notice } from '../ui/Notice';
import { PrivacyNotice } from '../ui/PrivacyNotice';
import { Screen } from '../ui/Screen';
import { Illustration } from '../ui/Illustration';
import { SexPills } from '../ui/SexPills';
import { Text } from '../ui/Text';

export interface ProfileFormScreenProps {
  /** Set when an existing profile is being edited. */
  profileId?: string;
  onDone(): void;
}

const NAME_MAX = 60;
/** The welcome picture's side, small enough to leave the form in view. */
const WELCOME = 200;
const EARLIEST = new Date(1900, 0, 1);

export function ProfileFormScreen({ profileId, onDone }: ProfileFormScreenProps) {
  const { api, store } = useServices();
  const { profiles, reload } = useSelectedProfile();
  const { palette } = useTheme();

  const [accepted, setAccepted] = useState<boolean | null>(null);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [name, setName] = useState('');
  const [sex, setSex] = useState<Sex | null>(null);
  const [dob, setDob] = useState<string | null>(null);
  const [tob, setTob] = useState<string | null>(null);
  const [place, setPlace] = useState<ConfirmedPlace | null>(null);
  const [offsetText, setOffsetText] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<{ first: boolean } | null>(null);
  const saving = useRef(false);

  useEffect(() => {
    void store.getMeta('privacy_seen').then((value) => setAccepted(value === '1'));
  }, [store]);

  useEffect(() => {
    if (!profileId) return;
    void store.getProfile(profileId).then((found) => {
      if (!found) return;
      setEditing(found);
      setName(found.name);
      setSex(found.sex);
      setDob(found.dob);
      setTob(found.tob);
      setPlace(found.place);
      setOffsetText(found.utcOffsetMinutes === null ? '' : String(found.utcOffsetMinutes));
      setAdvanced(found.utcOffsetMinutes !== null);
    });
  }, [profileId, store]);

  if (accepted === null) return <Screen title={copy.profileAdd} />;
  if (!accepted) {
    return (
      <Screen title={copy.appName}>
        <Illustration name="welcome" size={WELCOME} style={styles.welcome} />
        <PrivacyNotice onAccept={() => setAccepted(true)} />
      </Screen>
    );
  }

  const typedOffset = offsetText.trim() === '' ? null : Number(offsetText.trim());
  const offsetMinutes = typedOffset !== null && Number.isFinite(typedOffset) ? typedOffset : null;
  // The sex is required but is no part of the draft: the draft is what the
  // server is sent, and the sex stays on the phone.
  const draft: BirthDraft | null =
    name.trim() && sex && dob && tob && place
      ? { name: name.trim(), dob, tob, place, utcOffsetMinutes: offsetMinutes }
      : null;
  // What a disabled Continue is waiting for, in the order the form asks for it.
  const missing = ([
    name.trim() ? null : copy.profileName,
    sex ? null : copy.profileSex,
    dob ? null : copy.profileDob,
    tob ? null : copy.profileTob,
    place ? null : copy.profilePlace,
  ] as (string | null)[])
    .filter((label): label is string => label !== null)
    .map((label) => label.toLowerCase());

  async function ask(override?: number) {
    if (!draft) return;
    setBusy(true);
    setProblem(null);
    const asked: BirthDraft =
      override === undefined ? draft : { ...draft, utcOffsetMinutes: override };
    const answer = await previewChart(api, asked);
    if (override !== undefined) setOffsetText(String(override));
    if (answer.kind === 'failed') {
      setProblem(messageFor(answer.failure));
      setPreview(null);
    } else {
      setPreview(answer);
    }
    setBusy(false);
  }

  async function save() {
    if (saving.current || !draft || preview?.kind !== 'ready') return;
    saving.current = true;
    setBusy(true);
    const existing = await store.listProfiles();
    const profile: Profile = {
      id: editing?.id ?? newId(),
      name: draft.name.slice(0, NAME_MAX),
      sex,
      dob: draft.dob,
      tob: draft.tob,
      place: draft.place,
      utcOffsetMinutes: draft.utcOffsetMinutes,
      createdAt: editing?.createdAt ?? new Date().toISOString(),
    };
    await store.saveProfile(profile, preview.chart, preview.versions);
    await reload();
    setSaved({ first: existing.length === 0 });
    setBusy(false);
  }

  if (saved) {
    return (
      <Screen title={copy.appName}>
        {saved.first ? <Notice message={copy.firstSave} /> : null}
        <Button title={copy.profileDone} onPress={onDone} />
      </Screen>
    );
  }

  if (preview?.kind === 'ready' && draft && sex) {
    return (
      <Screen title={copy.profileCheck}>
        <ConfirmCard
          name={draft.name}
          sex={sex}
          dob={draft.dob}
          tob={draft.tob}
          place={draft.place}
          offsetMinutes={preview.offsetMinutes}
          busy={busy}
          onSave={() => void save()}
          onBack={() => setPreview(null)}
        />
      </Screen>
    );
  }

  return (
    <Screen title={editing ? copy.profileEdit : copy.profileAdd}>
      {profiles.length === 0 && !editing ? (
        <Illustration name="welcome" size={WELCOME} style={styles.welcome} />
      ) : null}
      <View style={styles.group}>
        <Text variant="label" tone="muted">
          {copy.profileName}
        </Text>
        <TextInput
          accessibilityLabel={copy.profileName}
          value={name}
          onChangeText={setName}
          maxLength={NAME_MAX}
          placeholder={copy.profileName}
          placeholderTextColor={palette.textMuted}
          style={[styles.field, { color: palette.text, backgroundColor: palette.surface }]}
        />
      </View>

      <View style={styles.group}>
        <Text variant="label" tone="muted">
          {copy.profileSex}
        </Text>
        <SexPills
          value={sex}
          onChoose={(chosen) => {
            setSex(chosen);
            setPreview(null);
          }}
        />
      </View>

      <DateTimeField
        label={copy.profileDob}
        mode="date"
        value={dob ? new Date(`${dob}T00:00:00`) : null}
        display={dob ? describeDob(dob) : copy.profileNotChosen}
        onChange={(picked) => setDob(toDobText(picked))}
        minimumDate={EARLIEST}
        maximumDate={new Date()}
      />

      <DateTimeField
        label={copy.profileTob}
        mode="time"
        value={tob ? timePickerValue(tob) : null}
        display={tob ? describeTime(tob) : copy.profileNotChosen}
        onChange={(picked) => setTob(toTobText(picked))}
      />
      <Notice message={copy.exactTimeNeeded} />

      <View style={styles.group}>
        <Text variant="label" tone="muted">
          {copy.profilePlace}
        </Text>
        {place ? (
          <Card>
            <Text>{place.name}</Text>
            <Button
              title={copy.placeChange}
              variant="quiet"
              onPress={() => {
                setPlace(null);
                setPreview(null);
              }}
            />
          </Card>
        ) : (
          <PlacePicker api={api} onPick={setPlace} />
        )}
      </View>

      <View style={styles.group}>
        <Button
          title={copy.profileAdvanced}
          variant="quiet"
          onPress={() => setAdvanced((shown) => !shown)}
        />
        {advanced ? (
          <View style={styles.group}>
            <Text variant="label" tone="muted">
              {copy.profileOffsetWhy}
            </Text>
            <TextInput
              accessibilityLabel={copy.profileOffsetMinutes}
              value={offsetText}
              onChangeText={setOffsetText}
              keyboardType="numbers-and-punctuation"
              placeholder={copy.profileOffsetMinutes}
              placeholderTextColor={palette.textMuted}
              style={[styles.field, { color: palette.text, backgroundColor: palette.surface }]}
            />
            {offsetMinutes === null ? null : <Text tone="muted">{formatOffset(offsetMinutes)}</Text>}
          </View>
        ) : null}
      </View>

      {preview?.kind === 'ambiguous' ? (
        <Card>
          <Text>{copy.profileAmbiguous}</Text>
          <Button
            title={fill(copy.profileBeforeChange, {
              offset: formatOffset(preview.beforeMinutes),
            })}
            onPress={() => void ask(preview.beforeMinutes)}
          />
          <Button
            title={fill(copy.profileAfterChange, { offset: formatOffset(preview.afterMinutes) })}
            onPress={() => void ask(preview.afterMinutes)}
          />
        </Card>
      ) : null}
      {preview?.kind === 'nonexistent' ? (
        <Notice kind="warning" message={copy.profileNonexistent} />
      ) : null}
      {problem ? <Notice kind="warning" message={problem} /> : null}

      <Button
        title={busy ? copy.chartLoading : copy.profileContinue}
        onPress={() => void ask()}
        disabled={draft === null || busy}
      />
      {missing.length > 0 ? (
        <Text tone="muted">{fill(copy.profileStillNeeded, { fields: missing.join(', ') })}</Text>
      ) : null}
    </Screen>
  );
}

/**
 * A profile id that never leaves the phone. An id is a primary key, so an
 * empty one would lose the profile: if the platform hands back nothing, this
 * still makes something unique rather than saving a row with no key.
 */
function newId(): string {
  const generated = Crypto.randomUUID?.();
  if (generated) return generated;
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

const styles = StyleSheet.create({
  group: { gap: space.sm },
  welcome: { alignSelf: 'center' },
  field: {
    minHeight: MIN_TAP,
    borderWidth: 0,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    fontSize: 16,
  },
});
