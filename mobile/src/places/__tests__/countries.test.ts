import type { components } from '../../api/generated/contract';
import countries from '../countries.json';
import { countryName, toPlace } from '../toPlace';

type CandidateRecord = components['schemas']['CandidateRecord'];

const HUBLI: CandidateRecord = {
  country: 'IN',
  district: 'Dharwad',
  elevation_assumed: false,
  elevation_m: 650,
  id: 1,
  latitude: 15.3647,
  longitude: 75.124,
  name: 'Hubli',
  near: null,
  state: 'Karnataka',
  timezone: 'Asia/Kolkata',
};

it('puts India first and every country once', () => {
  expect(countries[0]).toEqual({ code: 'IN', name: 'India' });
  expect(new Set(countries.map((country) => country.name)).size).toBe(countries.length);
  expect(new Set(countries.map((country) => country.code)).size).toBe(countries.length);
});

it('covers the countries people are born in', () => {
  expect(countries.map((country) => country.code)).toEqual(
    expect.arrayContaining(['US', 'GB', 'AE', 'MM']),
  );
  expect(countries.length).toBeGreaterThan(200);
});

it('leaves out groupings that are not countries', () => {
  expect(countries.map((country) => country.code)).toEqual(
    expect.not.arrayContaining(['EU', 'EZ', 'UN', 'ZZ', 'XA', 'XB']),
  );
});

it('lists the rest in alphabetical order', () => {
  const rest = countries.slice(1).map((country) => country.name);
  expect(rest).toEqual([...rest].sort((a, b) => a.localeCompare(b, 'en')));
});

it('names the country the server only gave a code for', () => {
  expect(countryName('IN')).toBe('India');
  expect(countryName('ZZ')).toBe('ZZ');
});

it('writes out where the place is', () => {
  expect(toPlace(HUBLI).name).toBe('Hubli, Dharwad, Karnataka, India');
});

it('leaves out the parts the server had nothing for', () => {
  expect(toPlace({ ...HUBLI, district: '', state: '' }).name).toBe('Hubli, India');
});

it('does not say the same name twice in a row', () => {
  expect(toPlace({ ...HUBLI, name: 'Delhi', district: 'Delhi', state: 'Delhi' }).name).toBe(
    'Delhi, India',
  );
});

it('keeps the elevation only when the server actually knew it', () => {
  expect(toPlace(HUBLI).elevationM).toBe(650);
  expect(toPlace({ ...HUBLI, elevation_assumed: true }).elevationM).toBeNull();
});

it('carries the coordinates and zone across unchanged', () => {
  expect(toPlace(HUBLI)).toMatchObject({
    latitude: 15.3647,
    longitude: 75.124,
    timezone: 'Asia/Kolkata',
  });
});
