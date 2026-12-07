import type { ApiClient, ChartRequest, NatalChartResult } from '../api/client';
import type { Failure, Versions } from '../api/failures';
import type { ConfirmedPlace, Profile } from '../store/store';

/** What the reader has entered so far, once a place has been confirmed. */
export interface BirthDraft {
  name: string;
  dob: string;
  tob: string;
  place: ConfirmedPlace;
  /** Set only when the reader chose between two clocks. */
  utcOffsetMinutes: number | null;
}

export type Preview =
  /** `offsetMinutes` is null only if the server left it out of the chart. */
  | { kind: 'ready'; chart: NatalChartResult; versions: Versions; offsetMinutes: number | null }
  /** The clock went back, so this time happened twice. */
  | { kind: 'ambiguous'; beforeMinutes: number; afterMinutes: number }
  /** The clock went forward, so this time never happened. */
  | { kind: 'nonexistent' }
  | { kind: 'failed'; failure: Failure };

/** The earliest birth date the ephemeris and the time-zone database cover. */
const EARLIEST_DOB = '1900-01-01';
/** The server's limit on a place name. */
const PLACE_NAME_MAX = 200;

export function birthDateProblem(dob: string, today: string): 'too-early' | 'future' | null {
  if (dob < EARLIEST_DOB) return 'too-early';
  if (dob > today) return 'future';
  return null;
}

/** The chart request for a draft or a saved profile. */
export function chartRequest(draft: BirthDraft | Profile): ChartRequest {
  return {
    dob: draft.dob,
    tob: draft.tob,
    latitude: draft.place.latitude,
    longitude: draft.place.longitude,
    elevation_m: draft.place.elevationM,
    timezone: draft.place.timezone,
    place_name: draft.place.name.slice(0, PLACE_NAME_MAX),
    ...(draft.utcOffsetMinutes === null ? {} : { utc_offset_minutes: draft.utcOffsetMinutes }),
  };
}

/** Works out the chart for a draft, naming the two clock problems by hand. */
export async function previewChart(api: ApiClient, draft: BirthDraft): Promise<Preview> {
  const result = await api.chart(chartRequest(draft));
  if (result.ok) {
    return {
      kind: 'ready',
      chart: result.data,
      versions: result.versions,
      offsetMinutes: result.data.metadata.utc_offset_minutes ?? null,
    };
  }
  const failure = result.failure;
  if (failure.kind === 'api' && failure.code === 'NONEXISTENT_TIME') return { kind: 'nonexistent' };
  if (failure.kind === 'api' && failure.code === 'AMBIGUOUS_TIME') {
    const offsets = failure.details.offsets_minutes;
    if (Array.isArray(offsets) && offsets.length === 2) {
      // The clock goes back, so the larger offset is the earlier of the two.
      const [beforeMinutes, afterMinutes] = [...(offsets as number[])].sort((a, b) => b - a);
      return { kind: 'ambiguous', beforeMinutes, afterMinutes };
    }
  }
  return { kind: 'failed', failure };
}
