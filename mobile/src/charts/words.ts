import type { NatalChartResult } from '../api/client';
import { copy } from '../copy';
import type { GlossaryKey } from '../copy/glossary';

type Dignity = NatalChartResult['planets']['Sun']['dignity'];

/** How strong a planet is in its sign, as one plain sentence. */
export const DIGNITY_LINE: Readonly<Record<Dignity, string>> = {
  Exalted: copy.chartDignityExalted,
  Own: copy.chartDignityOwn,
  Debilitated: copy.chartDignityDebilitated,
  Neutral: copy.chartDignityNeutral,
};

/** The traditional word for that strength. A neutral sign has none to look up. */
export const DIGNITY_TERM: Readonly<Partial<Record<Dignity, GlossaryKey>>> = {
  Exalted: 'exalted',
  Own: 'ownSign',
  Debilitated: 'debilitated',
};

/** `19.5369` → `19.54`, the precision the planet table already prints. */
export function degrees(value: number): string {
  return value.toFixed(2);
}

/** `[2, 5, 6]` → `2, 5 and 6`. */
export function numberList(values: readonly number[]): string {
  const words = values.map(String);
  if (words.length < 2) return words.join('');
  return `${words.slice(0, -1).join(', ')} ${copy.and} ${words[words.length - 1]}`;
}
