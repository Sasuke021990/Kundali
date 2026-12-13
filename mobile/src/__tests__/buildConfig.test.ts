/**
 * What a build needs before it can reach a tester's phone.
 *
 * Design section 9 gates public release on a beta, and a beta is a build
 * distributed through TestFlight or Play internal testing. Neither store
 * accepts a build without an identifier, and a build that points at the wrong
 * server fails on the device rather than here. These are pinned so that a
 * change to any of them is a deliberate act someone reviews.
 */
import appConfig from '../../app.json';
import easConfig from '../../eas.json';
import { resolveApiUrl } from '../services';

const REVERSE_DNS = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/;

it('names the app to both stores', () => {
  // Neither platform can build without one, and neither can be changed after
  // the first upload without starting a new listing.
  expect(appConfig.expo.ios.bundleIdentifier).toMatch(REVERSE_DNS);
  expect(appConfig.expo.android.package).toMatch(REVERSE_DNS);
  expect(appConfig.expo.ios.bundleIdentifier).toBe(appConfig.expo.android.package);
});

it('answers the export-compliance question in the config, not per upload', () => {
  // Left unset, every TestFlight upload waits on the encryption question
  // before testers can install it. The app does its own cryptography nowhere
  // and uses only HTTPS, which is the exempt case.
  expect(appConfig.expo.ios.config.usesNonExemptEncryption).toBe(false);
});

it('carries a build profile for the beta', () => {
  const beta = easConfig.build.beta;
  expect(beta).toBeTruthy();
  expect(beta.distribution).toBe('internal');
  // A beta build must be told where the server is; the default is a
  // development URL that no phone can reach.
  expect(beta.env.EXPO_PUBLIC_API_URL).toMatch(/^https:\/\//);
});

it('refuses a release build that was never told where the server is', () => {
  // The fallback is http://localhost:8000. On a phone that is the phone, so
  // every request fails, and iOS blocks cleartext HTTP in a release build
  // regardless. Failing here is loud; failing on the device is silent.
  expect(() => resolveApiUrl(undefined, false)).toThrow(/EXPO_PUBLIC_API_URL/);
  expect(resolveApiUrl(undefined, true)).toBe('http://localhost:8000');
  expect(resolveApiUrl('https://api.example.com', false)).toBe('https://api.example.com');
});

it('refuses a release build pointed at a cleartext server', () => {
  // App Transport Security blocks it on iOS and Android blocks it by default
  // from API 28, so a http:// URL is a build that cannot talk to anything.
  expect(() => resolveApiUrl('http://api.example.com', false)).toThrow(/https/);
});
