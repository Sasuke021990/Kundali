import { copy } from '../../copy';
import * as areas from '../areas';
import * as birth from '../birth';
import * as future from '../future';
import * as glossary from '../glossary';
import * as match from '../match';
import * as rules from '../rules';
import * as values from '../values';

type Line = [where: string, text: string];

/** Every string under a module or a table, named by the path to it. */
function strings(node: unknown, path: string): Line[] {
  if (typeof node === 'string') return [[path, node]];
  if (node === null || typeof node !== 'object') return [];
  return Object.entries(node).flatMap(([key, value]) => strings(value, `${path}.${key}`));
}

// Whole modules, not a list of tables: one added later is held to this
// without anybody having to remember it.
const READINGS: Line[] = [
  ...strings(areas, 'areas'),
  ...strings(birth, 'birth'),
  ...strings(future, 'future'),
  ...strings(glossary, 'glossary'),
  ...strings(match, 'match'),
  ...strings(rules, 'rules'),
  ...strings(values, 'values'),
];
const EVERYTHING: Line[] = [...READINGS, ...strings(copy, 'copy')];

/** The lines that break a rule, so a failure names them instead of a count. */
function offenders(pattern: RegExp, lines: Line[] = EVERYTHING): string[] {
  return lines.filter(([, text]) => pattern.test(text)).map(([where, text]) => `${where}: ${text}`);
}

it('looks at every module that holds a sentence', () => {
  // An import that stopped resolving to the tables would pass every rule below.
  const count = (prefix: string) =>
    EVERYTHING.filter(([where]) => where.startsWith(`${prefix}.`)).length;
  expect(count('values')).toBeGreaterThan(250);
  for (const module of ['areas', 'glossary', 'match', 'rules', 'copy']) {
    expect([module, count(module) > 10]).toEqual([module, true]);
  }
});

it('never tells the reader what will happen to them', () => {
  expect(offenders(/\byou(’|')?(ll| will)\b|\bis (going|bound) to\b|\bdestined\b/i)).toEqual([]);
});

it('offers, and never commands', () => {
  // At the head of a sentence, and after the "so" or "and" it can hide behind:
  // "Judgement is less reliable today, so avoid deciding".
  const command =
    /(^|[.!?] |, so |\band )(do|don[’']t|avoid|never|always|make sure|be sure|be careful|beware|guard|wait|expect|postpone|keep|leave|use this)\b/i;
  expect(offenders(command, READINGS)).toEqual([]);
  expect(offenders(/^(Do|Don[’']t|Avoid|Make sure|Be sure)\b/)).toEqual([]);
});

it('neither shouts nor condescends', () => {
  expect(offenders(/!|\b(simply|just|easy|easily|obviously|of course|merely)\b/i)).toEqual([]);
});

it('names the tradition when it says how people will be', () => {
  // A day cannot be short-tempered as a matter of fact. "Traditionally a day
  // of short tempers" says whose claim it is.
  const mood =
    /\b(tempers?|feelings?|arguments?|urge|complications|exposed|setbacks?|delays?|pushes back|less reliable)\b/i;
  const attributed = /\b(traditionally|said to|known for)\b/i;
  const { TITHI, NAKSHATRA, YOGA, KARANA, DAY_LORD, TARA } = values;
  const days = strings({ TITHI, NAKSHATRA, YOGA, KARANA, DAY_LORD, TARA }, 'values');
  const bare = days.flatMap(([where, text]) =>
    text
      .split(/(?<=[.!?]) /)
      .filter((sentence) => !/^(Good for|Not the (day|time)|Better for)\b/.test(sentence))
      .filter((sentence) => mood.test(sentence) && !attributed.test(sentence))
      .map((sentence) => `${where}: ${sentence}`),
  );
  expect(bare).toEqual([]);
});

it('hedges once at most', () => {
  expect(
    offenders(/\b(may|might|could|perhaps|possibly)\b[^.]*\b(may|might|possibly|perhaps|potentially|somewhat)\b/i),
  ).toEqual([]);
});

it('goes nowhere near harm', () => {
  const harm =
    /\b(ill|illness|sick\w*|disease\w*|death|dead|deadly|die|dies|dying|fatal|lifespan|longevity|divorce\w*|widow\w*|infertil\w*|fertil\w*|pregnan\w*|childless\w*|lawsuit\w*|litigation|courts?|diagnos\w*|medicine\w*|medical|surgery|surgical|cure[sd]?|heal|heals|healing|health\w*|accidents?|injur\w*|suicid\w*|curse[sd]?|doom\w*|treating (someone|somebody|people))\b/i;
  // Health and routine is the one area named for the word, and only by name:
  // its lines speak of routine and energy, never of illness (design decision 9).
  const named = /\bhealth and routine\b/gi;
  const lines = EVERYTHING.map(([where, text]): Line => [where, text.replace(named, '')]);
  expect(offenders(harm, lines)).toEqual([]);
});
