import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SOURCE_ROOT = join(__dirname, '..');
const SKIPPED = new Set(['__tests__', '__fixtures__', 'generated']);

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const full = join(directory, entry);
    if (statSync(full).isDirectory()) {
      return SKIPPED.has(entry) ? [] : sourceFiles(full);
    }
    return /\.(ts|tsx)$/.test(entry) ? [full] : [];
  });
}

function filesContaining(pattern: RegExp): string[] {
  return sourceFiles(SOURCE_ROOT)
    .filter((file) => pattern.test(readFileSync(file, 'utf8')))
    .map((file) => file.slice(SOURCE_ROOT.length + 1).replace(/\\/g, '/'));
}

// Birth details, coordinates and place text must never reach a log.
it('never writes to the console', () => {
  expect(filesContaining(/\bconsole\./)).toEqual([]);
});

// Without this, an empty result above could mean the walk found nothing at all.
it('walks the app source', () => {
  expect(sourceFiles(SOURCE_ROOT).length).toBeGreaterThan(3);
});
