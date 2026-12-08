// Writes src/places/countries.json from Node's own region names, so the app
// can show a country name for the two-letter code the server sends.
// Run with: node scripts/generate-countries.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'places', 'countries.json');

/** Groupings and placeholders that are not countries anyone is born in. */
const NOT_COUNTRIES = new Set(['EU', 'EZ', 'UN', 'ZZ', 'XA', 'XB']);
const FIRST = 'IN';

const names = new Intl.DisplayNames(['en'], { type: 'region' });
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const found = [];
for (const first of letters) {
  for (const second of letters) {
    const code = `${first}${second}`;
    if (NOT_COUNTRIES.has(code)) continue;
    const name = names.of(code);
    // `of` echoes the code back when it knows no name for it.
    if (!name || name === code) continue;
    // Keeps real regions out of reserved and user-assigned ranges.
    if (new Intl.Locale(`und-${code}`).region !== code) continue;
    found.push({ code, name });
  }
}

found.sort((a, b) => a.name.localeCompare(b.name, 'en'));
const india = found.find((country) => country.code === FIRST);
if (!india) throw new Error(`${FIRST} is missing from the region list`);
const ordered = [india, ...found.filter((country) => country.code !== FIRST)];

writeFileSync(OUT, `${JSON.stringify(ordered, null, 2)}\n`, 'utf8');
console.log(`wrote ${ordered.length} countries to ${OUT}`);
