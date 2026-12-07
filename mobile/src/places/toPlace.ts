import type { LocatedRecord } from '../api/client';
import type { components } from '../api/generated/contract';
import type { ConfirmedPlace } from '../store/store';
import countries from './countries.json';

type CandidateRecord = components['schemas']['CandidateRecord'];

const NAMES = new Map(countries.map((country) => [country.code, country.name]));

/** The server sends only a two-letter code; this is what the reader sees. */
export function countryName(code: string): string {
  return NAMES.get(code) ?? code;
}

/** A searched row as a place to save: one readable line plus the hard facts. */
export function toPlace(candidate: CandidateRecord): ConfirmedPlace {
  const parts: string[] = [];
  for (const part of [
    candidate.name,
    candidate.district,
    candidate.state,
    countryName(candidate.country),
  ]) {
    const text = part?.trim() ?? '';
    // Districts often repeat the town or the state; saying it twice reads badly.
    if (text.length === 0 || text === parts[parts.length - 1]) continue;
    parts.push(text);
  }
  return {
    name: parts.join(', '),
    latitude: candidate.latitude,
    longitude: candidate.longitude,
    elevationM: candidate.elevation_assumed ? null : candidate.elevation_m,
    timezone: candidate.timezone,
  };
}

/** Coordinates the reader typed, with the zone the server worked out. */
export function coordinatePlace(
  latitude: number,
  longitude: number,
  located: LocatedRecord,
): ConfirmedPlace {
  return {
    name: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
    latitude,
    longitude,
    elevationM: located.elevation_assumed ? null : located.elevation_m,
    timezone: located.timezone,
  };
}
