import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import type { ApiClient, StateRecord } from '../api/client';
import { messageFor } from '../api/failures';
import type { components } from '../api/generated/contract';
import { copy, fill } from '../copy';
import type { ConfirmedPlace } from '../store/store';
import { MIN_TAP, radius, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { Text } from '../ui/Text';
import { ChoiceList } from './ChoiceList';
import countries from './countries.json';
import { coordinatePlace, toPlace } from './toPlace';
import { usePlaceSearch } from './usePlaceSearch';

type CandidateRecord = components['schemas']['CandidateRecord'];

export interface PlacePickerProps {
  api: ApiClient;
  onPick(place: ConfirmedPlace): void;
}

const COUNTRY_CHOICES = countries.map((country) => ({
  value: country.code,
  label: country.name,
}));

/** Country, then state, then the town field; coordinates under Advanced. */
export function PlacePicker({ api, onPick }: PlacePickerProps) {
  const [country, setCountry] = useState('IN');
  const [states, setStates] = useState<StateRecord[]>([]);
  const [state, setState] = useState<string | null>(null);
  const search = usePlaceSearch(api, country, state);

  useEffect(() => {
    let current = true;
    setStates([]);
    setState(null);
    void api.states(country).then((result) => {
      if (current && result.ok) setStates(result.data);
    });
    return () => {
      current = false;
    };
  }, [api, country]);

  // The districts worth offering are the ones the loaded rows actually use.
  const districts = useMemo(() => {
    const seen = new Set<string>();
    for (const found of search.candidates) {
      const name = found.district.trim();
      if (name) seen.add(name);
    }
    return [...seen].sort((a, b) => a.localeCompare(b, 'en')).map((n) => ({ value: n, label: n }));
  }, [search.candidates]);

  const nothingFound = search.status === 'done' && search.candidates.length === 0;

  return (
    <View style={styles.page}>
      <ChoiceList
        label={copy.placeCountry}
        choices={COUNTRY_CHOICES}
        value={country}
        onChange={(code) => setCountry(code ?? 'IN')}
        collapsible
      />
      <ChoiceList
        label={copy.placeState}
        choices={states.map((record) => ({ value: record.code, label: record.name }))}
        value={state}
        onChange={setState}
        anyLabel={copy.placeAnywhere}
      />

      <View style={styles.group}>
        <Text variant="label" tone="muted">
          {copy.placeTown}
        </Text>
        <Field
          label={copy.placeTown}
          value={search.query}
          onChangeText={search.setQuery}
          autoCapitalize="words"
        />
        <Text variant="label" tone="muted">
          {copy.placeHint}
        </Text>
      </View>

      {districts.length > 1 ? (
        <ChoiceList
          label={copy.placeDistrict}
          choices={districts}
          value={search.district}
          onChange={search.setDistrict}
          anyLabel={copy.placeAnywhere}
        />
      ) : null}

      {search.status === 'searching' ? (
        <Text tone="muted">{copy.placeSearching}</Text>
      ) : null}
      {search.status === 'failed' && search.failure ? (
        <Notice kind="warning" message={messageFor(search.failure)} />
      ) : null}
      {nothingFound ? <Notice message={copy.placeNotFound} /> : null}

      <View>
        {search.candidates.map((found) => (
          <Row key={found.id} candidate={found} onPress={() => onPick(toPlace(found))} />
        ))}
      </View>
      {search.candidates.length > 0 && search.candidates.length < search.total ? (
        <Button title={copy.placeMore} variant="secondary" onPress={search.loadMore} />
      ) : null}

      <Advanced api={api} onPick={onPick} />
    </View>
  );
}

function Row({ candidate, onPress }: { candidate: CandidateRecord; onPress(): void }) {
  const { palette } = useTheme();
  const where = [candidate.district, candidate.state].filter((part) => part.trim()).join(', ');
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.row, { borderBottomColor: palette.border }]}
    >
      <Text>{candidate.name}</Text>
      {where ? (
        <Text variant="label" tone="muted">
          {where}
        </Text>
      ) : null}
      {candidate.near ? (
        <Text variant="label" tone="muted">
          {fill(copy.placeNear, {
            distance: candidate.near.distance_km,
            place: candidate.near.name,
          })}
        </Text>
      ) : null}
    </Pressable>
  );
}

function Advanced({ api, onPick }: PlacePickerProps) {
  const [open, setOpen] = useState(false);
  const [latitudeText, setLatitudeText] = useState('');
  const [longitudeText, setLongitudeText] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  async function use() {
    const latitude = Number(latitudeText.trim());
    const longitude = Number(longitudeText.trim());
    const usable =
      latitudeText.trim() !== '' &&
      longitudeText.trim() !== '' &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      Math.abs(latitude) <= 90 &&
      Math.abs(longitude) <= 180;
    if (!usable) {
      setProblem(copy.placeCoordinateRange);
      return;
    }
    setProblem(null);
    const result = await api.locate(latitude, longitude);
    if (!result.ok) {
      setProblem(messageFor(result.failure));
      return;
    }
    onPick(coordinatePlace(latitude, longitude, result.data));
  }

  return (
    <View style={styles.group}>
      <Button
        title={copy.placeAdvanced}
        variant="quiet"
        onPress={() => setOpen((shown) => !shown)}
      />
      {open ? (
        <View style={styles.group}>
          <Field
            label={copy.placeLatitude}
            value={latitudeText}
            onChangeText={setLatitudeText}
            keyboardType="numbers-and-punctuation"
            invalid={problem !== null}
          />
          <Field
            label={copy.placeLongitude}
            value={longitudeText}
            onChangeText={setLongitudeText}
            keyboardType="numbers-and-punctuation"
            invalid={problem !== null}
          />
          {problem ? <Notice kind="warning" message={problem} /> : null}
          <Button title={copy.placeUseCoordinates} variant="secondary" onPress={() => void use()} />
        </View>
      ) : null}
    </View>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChangeText(text: string): void;
  invalid?: boolean;
  autoCapitalize?: 'none' | 'words';
  keyboardType?: 'default' | 'numbers-and-punctuation';
}

function Field({ label, invalid = false, ...rest }: FieldProps) {
  const { palette } = useTheme();
  return (
    <TextInput
      accessibilityLabel={label}
      aria-invalid={invalid}
      placeholder={label}
      placeholderTextColor={palette.textMuted}
      autoCorrect={false}
      style={[
        styles.field,
        { color: palette.text, borderColor: invalid ? palette.danger : palette.border },
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  page: { gap: space.lg },
  group: { gap: space.sm },
  field: {
    minHeight: MIN_TAP,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    fontSize: 16,
  },
  row: {
    minHeight: MIN_TAP,
    justifyContent: 'center',
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
