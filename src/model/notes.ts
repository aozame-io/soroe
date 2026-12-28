/**
 * What a model changed or left out of the data, with the place: a config with one wrong value still
 * works, and the user gets to know which one it is. Models tell it with `note` while they run (they
 * run at once, without waiting for anything), and `noting` gathers it.
 */
import type { BaseIssue } from '#vendor/valibot.js';

type Place = string | number;

let place: readonly Place[] = [];
let notes: string[] | undefined;

/** `refs.design.title`, `staticDirs[0]`, `previewHead()` */
const written = (path: readonly Place[]): string =>
  path.reduce<string>((before, part) => {
    if (typeof part === 'number') return `${before}[${String(part)}]`;
    if (part === '') return before;
    return before === '' || part === '()' ? `${before}${part}` : `${before}.${part}`;
  }, '');

/** Whether someone gathers the notes: where nobody does (`read`), there is no need to keep the place. */
export const isNoting = (): boolean => notes !== undefined;

/** Tells something about the value that is being checked. */
export function note(problem: string): void {
  notes?.push(`${written(place)} ${problem}`.trim());
}

/** Hands on a note that `noting` gathered: its place is in it already. */
export function pass(noted: string): void {
  notes?.push(noted);
}

const limit = (expected: string | null): string => (expected ?? '').replace(/^[<>]=/u, '');

const shorten = (value: string): string => (value.length > 60 ? `${value.slice(0, 59)}…` : value);

const kindOf = (value: unknown): string => {
  if (value === null || value === undefined) return String(value);
  if (Array.isArray(value)) return 'a list';
  return typeof value === 'object' ? 'an object' : `a ${typeof value}`;
};

const KINDS: Readonly<Record<string, string>> = { Array: 'a list', Object: 'an object' };

/** The issues of every form a union can have, also of unions in it. */
const formsOf = ({ issues }: BaseIssue<unknown>): BaseIssue<unknown>[] =>
  (issues ?? []).flatMap((one) => (one.type === 'union' ? formsOf(one) : [one]));

/** `a string or a list`: what an issue of a schema or of a `custom` asks for. */
function wantedBy(issue: BaseIssue<unknown>): string {
  const { type, expected, message } = issue;
  if (type === 'union') return [...new Set(formsOf(issue).map(wantedBy))].join(' or ');
  if (type === 'custom' || type === 'check')
    return message.replace(/^expected /u, '').replace(/, received .*$/u, '');
  const kind = expected ?? '';
  return KINDS[kind] ?? (/^[a-z]+$/u.test(kind) && type !== 'literal' ? `a ${kind}` : kind);
}

/**
 * What is wrong with a value, for the one who wrote it. The value itself is only told where it
 * should have been one of some fixed words: any other may be a secret (`env`).
 */
export function reasonOf(issue: BaseIssue<unknown>): string {
  const { type, expected, received, input, message } = issue;
  if (type === 'max_length')
    return `it has ${received} characters, at most ${limit(expected)} are allowed`;
  if (type === 'min_length') return 'it is empty';
  if (type === 'max_value') return `${received} is more than ${limit(expected)}`;
  if (type === 'min_value') return `${received} is less than ${limit(expected)}`;
  if (type === 'picklist' && typeof input === 'string')
    return `expected ${wantedBy(issue)}, received ${shorten(received)}`;
  // A `check`, a `custom` or a `guard`: its message is ours
  if (type === 'check' || type === 'custom' || type === 'guard') return message;
  // One of the forms was right but for what a `guard` asks
  const almost = formsOf(issue).find((one) => one.type === 'guard');
  return almost?.message ?? `expected ${wantedBy(issue)}, received ${kindOf(input)}`;
}

/** Runs the check of the value at `part` of the present one. */
export function at<T>(part: Place, check: () => T): T {
  const outer = place;
  place = [...outer, part];
  try {
    return check();
  } finally {
    place = outer;
  }
}

/** Runs a check, and gives what was noted with its result. */
export function noting<T>(check: () => T): { result: T; notes: string[] } {
  const outer = notes;
  const own: string[] = [];
  notes = own;
  try {
    return { result: check(), notes: own };
  } finally {
    notes = outer;
  }
}
