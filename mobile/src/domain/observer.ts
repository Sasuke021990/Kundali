import type { ApiClient } from '../api/client';
import type { Failure } from '../api/failures';
import type { ConfirmedPlace } from '../store/store';

/** Where the panchanga is being worked out for, and what to call that place. */
export interface Observer {
  latitude: number;
  longitude: number;
  elevationM: number | null;
  timezone: string;
  label: string;
}

/**
 * Two decimal places is a little over a kilometre — close enough for sunrise
 * and the windows, too coarse to point at anyone's door.
 */
const PLACES = 2;

function round(value: number): number {
  return Number(value.toFixed(PLACES));
}

export function isObserver(value: Observer | Failure): value is Observer {
  return 'timezone' in value;
}

/** The phone's own position, rounded, with the zone the server reads from it. */
export async function observerFromDevice(
  api: ApiClient,
  position: { latitude: number; longitude: number },
): Promise<Observer | Failure> {
  const latitude = round(position.latitude);
  const longitude = round(position.longitude);
  const answer = await api.locate(latitude, longitude);
  if (!answer.ok) return answer.failure;
  return {
    latitude,
    longitude,
    // An assumed elevation is the server's guess, not a reading: keep neither.
    elevationM: answer.data.elevation_assumed ? null : answer.data.elevation_m,
    timezone: answer.data.timezone,
    label: `${latitude.toFixed(PLACES)}, ${longitude.toFixed(PLACES)}`,
  };
}

/** A place the reader already confirmed carries everything an observer needs. */
export function observerFromPlace(place: ConfirmedPlace): Observer {
  return {
    latitude: place.latitude,
    longitude: place.longitude,
    elevationM: place.elevationM,
    timezone: place.timezone,
    label: place.name,
  };
}
