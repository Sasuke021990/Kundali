import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { ApiClient, StateRecord } from '../api/client';
import type { Failure } from '../api/failures';
import { messageFor } from '../api/failures';
import type { components } from '../api/generated/contract';
import { copy, fill } from '../copy';
import type { ConfirmedPlace } from '../store/store';
import { MIN_TAP, space } from '../theme/tokens';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { Text } from '../ui/Text';
import { ChoiceList } from './ChoiceList';
import countries from './countries.json';
import { Field } from './Field';
import { coordinatePlace, toPlace } from './toPlace';
import { MIN_QUERY, usePlaceSearch } from './usePlaceSearch';

type CandidateRecord = components['schemas']['CandidateRecord'];

export interface PlacePickerProps {
  api: ApiClient;
  onPick(place: ConfirmedPlace): void;
}

const COUNTRY_CHOICES = countries.map((country) => ({
  value: country.code,
  label: country.name,
}));

/**
 * Country, then state, then district, then the town itself: four choices, each
 * found by typing. No box lists anything until three letters are in, and then
 * it shows only the names that match.
 *
 * The cascade needs data at every step, and two of them can be empty: 19
 * countries have places but no states at all, and 36,842 rows carry no
 * district. Where a step has nothing to offer, the town field takes over for
 * that country, because a town listing can only be asked for by state and
 * district. Coordinates stay under Advanced for a place in neither.
 */
export function PlacePicker({ api, onPick }: PlacePickerProps) {
  const [country, setCountry] = useState('IN');
  const [states, setStates] = useState<StateRecord[]>([]);
  const [state, setState] = useState<string | null>(null);
  const [districts, setDistricts] = useState<string[] | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [problem, setProblem] = useState<Failure | null>(null);
  const [typing, setTyping] = useState(false);
  const search = usePlaceSearch(api, country, state);

  useEffect(() => {
    let current = true;
    setStates([]);
    setState(null);
    setDistricts(null);
    setDistrict(null);
    setProblem(null);
    void api.states(country).then((result) => {
      if (!current) return;
      if (result.ok) setStates(result.data);
      else setProblem(result.failure);
    });
    return () => {
      current = false;
    };
  }, [api, country]);

  useEffect(() => {
    let current = true;
    setDistricts(null);
    setDistrict(null);
    setProblem(null);
    if (state === null) return;
    void api.districts(country, state).then((result) => {
      if (!current) return;
      if (result.ok) setDistricts(result.data);
      else setProblem(result.failure);
    });
    return () => {
      current = false;
    };
  }, [api, country, state]);

  // The cascade cannot reach everything, so the field stays reachable. It is
  // shown outright where the cascade has nowhere to go - a country with no
  // states, a state whose places carry no district - and behind a button
  // otherwise, for the 2,718 Indian places that are in no district at all and
  // for a reader who does not know which present-day state holds their
  // village.
  // A list that failed is empty too, and the two must not read alike: a
  // request that could not be made says so, rather than telling the reader
  // their birth place is in no district.
  const stranded =
    problem === null && (states.length === 0 || (districts !== null && districts.length === 0));
  const byTyping = stranded || typing;
  const nothingFound = search.status === 'done' && search.candidates.length === 0;

  return (
    <View style={styles.page}>
      <ChoiceList
        label={copy.placeCountry}
        choices={COUNTRY_CHOICES}
        value={country}
        onChange={(code) => setCountry(code ?? 'IN')}
        collapsible
        filter={{ label: copy.placeCountryFilter, noMatch: copy.placeNoCountryMatch, testID: 'country-filter' }}
      />
      {states.length > 0 ? (
        <ChoiceList
          label={copy.placeState}
          choices={states.map((record) => ({ value: record.code, label: record.name }))}
          value={state}
          onChange={setState}
          collapsible
          filter={{ label: copy.placeStateFilter, noMatch: copy.placeNoStateMatch, testID: 'state-filter' }}
        />
      ) : null}
      {districts !== null && districts.length > 0 ? (
        <ChoiceList
          label={copy.placeDistrict}
          choices={districts.map((name) => ({ value: name, label: name }))}
          value={district}
          onChange={setDistrict}
          collapsible
          filter={{
            label: copy.placeDistrictFilter,
            noMatch: copy.placeNoDistrictMatch,
            testID: 'district-filter',
          }}
        />
      ) : null}

      {problem ? <Notice kind="warning" message={messageFor(problem)} /> : null}

      {byTyping ? (
        <View style={styles.group}>
          <Text variant="label" tone="muted">
            {stranded ? copy.placeNoDistricts : copy.placeTownByName}
          </Text>
          <Field
            label={copy.placeTown}
            value={search.query}
            onChangeText={search.setQuery}
            autoCapitalize="words"
          />
          {search.query.trim().length < MIN_QUERY ? (
            <Text variant="label" tone="muted">
              {copy.placeMinLetters}
            </Text>
          ) : null}
          <Text variant="label" tone="muted">
            {copy.placeHint}
          </Text>
          {search.status === 'searching' ? <Text tone="muted">{copy.placeSearching}</Text> : null}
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
        </View>
      ) : (
        <View style={styles.group}>
          <Text variant="label" tone="muted" accessibilityRole="header">
            {copy.placeTown}
          </Text>
          {state !== null && district !== null ? (
            <TownList
              // A district's list, its paging and what was typed into it all
              // belong to that district, so another one starts afresh.
              key={[country, state, district].join('/')}
              api={api}
              country={country}
              state={state}
              district={district}
              onPick={onPick}
            />
          ) : null}
          <Button title={copy.placeTypeInstead} variant="quiet" onPress={() => setTyping(true)} />
        </View>
      )}

      <Advanced api={api} onPick={onPick} />
    </View>
  );
}

/**
 * The towns of one district, found by name: nothing is listed until three
 * letters are typed, and then only the places that match.
 */
function TownList({
  api,
  country,
  state,
  district,
  onPick,
}: PlacePickerProps & { country: string; state: string; district: string }) {
  const search = usePlaceSearch(api, country, state, district);
  const enough = search.query.trim().length >= MIN_QUERY;
  // Idle counts as waiting once there are letters enough: the request is not
  // out yet, and saying "nothing matches" in that gap would be a guess.
  const waiting = enough && (search.status === 'idle' || search.status === 'searching');
  const shown = search.candidates.length;

  return (
    <>
      <Field
        label={copy.placeTownFilter}
        value={search.query}
        onChangeText={search.setQuery}
        autoCapitalize="words"
        testID="town-filter"
      />
      {!enough ? (
        <Text variant="label" tone="muted">
          {copy.placeMinLetters}
        </Text>
      ) : null}
      {waiting ? <Text tone="muted">{copy.placeSearching}</Text> : null}
      {enough && search.failure ? <Notice kind="warning" message={messageFor(search.failure)} /> : null}
      {enough && search.status === 'done' && shown === 0 ? <Notice message={copy.placeNoTownMatch} /> : null}
      {enough && search.total > shown ? (
        <Text variant="label" tone="muted">
          {fill(copy.placeSomeOfMatches, { shown, total: search.total })}
        </Text>
      ) : null}
      <View>
        {enough
          ? search.candidates.map((town) => (
              <Row key={town.id} candidate={town} onPress={() => onPick(toPlace(town))} />
            ))
          : null}
      </View>
      {enough && search.total > shown ? (
        <Button title={copy.placeMore} variant="secondary" onPress={search.loadMore} />
      ) : null}
    </>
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

const styles = StyleSheet.create({
  page: { gap: space.lg },
  group: { gap: space.sm },
  row: {
    minHeight: MIN_TAP,
    justifyContent: 'center',
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
