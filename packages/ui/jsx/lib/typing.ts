/** What typing a date and typing a time have in common. */
export type PartName =
  | 'era'
  | 'year'
  | 'month'
  | 'day'
  | 'hour'
  | 'minute'
  | 'second'
  | 'dayPeriod';
export const NUMBER_PARTS = ['year', 'month', 'day', 'hour', 'minute', 'second'] as const;
const PARTS: readonly PartName[] = ['era', ...NUMBER_PARTS, 'dayPeriod'];
export const partNamed = (name: string | undefined): PartName | undefined =>
  PARTS.find((part) => part === name);
/** What is typed or chosen in each part, in the digits of the locale. */
export type Texts = Partial<Record<PartName, string>>;
/** A part, or the sign between two. */
export type Piece = { part: PartName } | { sign: string };
/** The numbers stay together: Arabic writes from the right, but `٩:٠٥` from the left. */
export type Pieces = {
  before: readonly Piece[];
  numbers: readonly Piece[];
  after: readonly Piece[];
  direction: 'ltr' | 'rtl';
};
type Choice = { id: string; title: string };
export type Limits = { min: number; max: number; length: number };

export type Typing = {
  pieces: Pieces;
  /** Where the arrow keys begin in an empty part. */
  start: Texts;
  /** The parts that are words. */
  choices: Partial<Record<PartName, readonly Choice[]>>;
  limits: Partial<Record<PartName, Limits>>;
  textsOf: (value: string) => Texts;
  /** Undefined while there is no whole value, or there is no such day. */
  valueOf: (texts: Texts) => string | undefined;
};

const RIGHT_TO_LEFT = '\u200F';
/** The part a piece of `Intl` stands for. */
const numberOf = (type: string): PartName | undefined => NUMBER_PARTS.find((name) => name === type);

/** The order of the parts and the signs between them, out of what `Intl` writes. */
export function piecesOf(parts: readonly Intl.DateTimeFormatPart[], hasEra = false): Pieces {
  const pieces = parts.map(({ type, value }): Piece => {
    const part = numberOf(type);
    if (part !== undefined) return { part };
    if (type === 'dayPeriod' || (type === 'era' && hasEra)) return { part: type };
    // The same sign wherever it is drawn: Node writes U+202F before AM, Chrome a plain space
    return { sign: value.replaceAll(/[\u200E\u200F]/gu, '').replaceAll(/[\u202F\u00A0]/gu, ' ') };
  });
  const isNumberAt = (i: number): boolean => numberOf(parts[i]?.type ?? '') !== undefined;
  const first = pieces.findIndex((_piece, i) => isNumberAt(i));
  const last = pieces.findLastIndex((_piece, i) => isNumberAt(i));
  return {
    before: pieces.slice(0, first),
    numbers: pieces.slice(first, last + 1),
    after: pieces.slice(last + 1),
    direction: parts.some(({ value }) => value.includes(RIGHT_TO_LEFT)) ? 'rtl' : 'ltr',
  };
}

/** Writes a number in the digits of a locale: ٠٩ in Egypt. */
export function digitsIn(locale: string): (n: number, length: number) => string {
  const intl = new Intl.NumberFormat(locale, { useGrouping: false });
  const zero = intl.format(0);
  return (n, length) => intl.format(n).padStart(length, zero);
}

const DIGIT = /^\p{Nd}$/u;
/** The digits of a script stand in a row, so how far one is from the first is what it is worth. */
function worth(digit: string): number {
  const at = digit.codePointAt(0) ?? 0;
  let n = 0;
  // oxlint-disable-next-line no-restricted-syntax -- counts back to the zero of the script
  while (n < 9 && DIGIT.test(String.fromCodePoint(at - n - 1))) n += 1;
  return n;
}

/** The digits in a text, whatever the script and the width: `２２`, `٢٢` and `22` are the same. */
export const digitsOf = (text: string): number[] =>
  Array.from(text.normalize('NFKC').matchAll(/\p{Nd}/gu), ([digit]) => worth(digit));

export function numberIn(text: string | undefined): number | undefined {
  const digits = digitsOf(text ?? '');
  return digits.length === 0 ? undefined : Number(digits.join(''));
}

/** Whether nothing more can be typed in a part: `4` is April, as there is no month 40. */
export function isFull(text: string, { max, length }: Limits): boolean {
  const n = numberIn(text) ?? 0;
  return digitsOf(text).length >= length || (length === 2 && n * 10 > max);
}

/** One up or down, round past the ends. */
export function stepped(
  text: string | undefined,
  by: 1 | -1,
  start: string | undefined,
  { min, max }: Limits,
): number {
  const n = numberIn(text);
  if (n === undefined) return numberIn(start) ?? min;
  if (n + by > max) return min;
  return n + by < min ? max : n + by;
}
