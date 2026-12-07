/**
 * Every word the app shows. One place, so the wording can be checked and later
 * translated. `{name}` marks a value filled in at the point of use.
 */

export const copy = {
  appName: 'GrahaGanita',
  tagline: 'Simple Planetary Math. No Guesswork.',

  privacyNotice:
    'To work out your results, the app sends birth details and places to our server. ' +
    'The server does not keep them. It keeps an anonymous ID for this install and, for up to ' +
    '14 days, your internet address. Saved profiles stay on this phone and in the phone’s own backup.',
  locationWhy:
    'Sunrise and Rahu Kaalam depend on where you are. The app uses your approximate location, ' +
    'rounded to about 1 km.',
  exactTimeNeeded: 'Enter the exact birth time. A guessed time gives a wrong chart.',
  firstSave:
    'Saved on this phone. This profile is stored on your phone and its backup, not in an account.',
  placeHint: 'Type the town name in English letters for best results.',
  placeNotFound:
    'No match. Try the present-day state name or the nearest town, or enter coordinates under Advanced.',
  noSunrise: 'The Sun does not rise here today, so there are no daytime windows.',
  beforeSunrise: 'The traditional day changes at sunrise. This is the coming day.',
  chartChanged: 'This chart was recalculated and some positions changed.',
  timeNote: 'This result depends on the exact birth time.',
  laterBuild: 'Arrives in a later build.',

  // Place picker.
  placeCountry: 'Country',
  placeState: 'State or region',
  placeDistrict: 'District',
  placeTown: 'Town or village',
  placeAnywhere: 'Anywhere',
  placeChange: 'Change',
  placeSearching: 'Searching…',
  placeMore: 'Show more',
  placeNear: '{distance} km from {place}',
  placeAdvanced: 'Advanced',
  placeLatitude: 'Latitude',
  placeLongitude: 'Longitude',
  placeUseCoordinates: 'Use these coordinates',
  placeCoordinateRange: 'Latitude is between -90 and 90. Longitude is between -180 and 180.',

  // Failures.
  offline: 'No internet connection.',
  serviceDown: 'The service is not answering. Try again.',
  serviceBusy: 'Service busy, try again in {seconds} seconds.',
  updateRequired: 'Update the app to continue. Your saved charts are still here.',
} as const;

export type CopyKey = keyof typeof copy;

/** Fills `{name}` placeholders. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in values ? String(values[key]) : whole,
  );
}
