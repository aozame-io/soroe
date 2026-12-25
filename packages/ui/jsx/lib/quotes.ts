/**
 * Finds words of a text again after the text has changed: the words themselves, and a little of what stood
 * before and after them, which tells one "Total" from the next.
 */

export type Quote = {
  text: string;
  /** What stood right before it, up to 32 characters. Left out at the start of the text. */
  before?: string;
  /** What stood right after it. Left out at the end. */
  after?: string;
};

/** How much is kept on each side. */
export const AROUND = 32;
/** So many characters beside it must be the same, on one side at least, for a short quote to be the same one. */
const ENOUGH = 8;
/** A quote this long is told by itself. */
export const LONG = 24;

/** The part of a text from `start` to `end`, with what is around it. The space at its ends is left out. */
export function quoteAt(text: string, start: number, end: number): Quote | undefined {
  const words = text.slice(start, end);
  const [from, to] = [
    start + words.length - words.trimStart().length,
    start + words.trimEnd().length,
  ];
  if (from >= to) return undefined;
  // Not half of a character that takes two units
  const before = text.slice(Math.max(0, from - AROUND), from).replace(/^[\uDC00-\uDFFF]/u, '');
  const after = text.slice(to, to + AROUND).replace(/[\uD800-\uDBFF]$/u, '');
  return {
    text: text.slice(from, to),
    ...(before.trim() === '' ? {} : { before }),
    ...(after.trim() === '' ? {} : { after }),
  };
}

/** A text without its white space, and where each unit of it was. */
function squeezed(text: string): { units: string; places: number[] } {
  let units = '';
  const places: number[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- runs for every letter of the file
  for (let i = 0; i < text.length; i += 1) {
    const unit = text.charAt(i);
    if (/\s/u.test(unit)) continue;
    units += unit;
    places.push(i);
  }
  return { units, places };
}

/** How many units two texts have in common, from the end of both or from the start. */
function common(a: string, b: string, from: 'start' | 'end'): number {
  const most = Math.min(a.length, b.length);
  // oxlint-disable-next-line no-restricted-syntax -- stops at the first letters that differ
  for (let i = 0; i < most; i += 1) {
    const [x, y] = from === 'start' ? [i, i] : [a.length - 1 - i, b.length - 1 - i];
    if (a[x] !== b[y]) return i;
  }
  return most;
}

/**
 * How much of what is around a quote is around the same words somewhere else too. Nothing when so little is
 * the same that they are taken for others.
 */
export function likeness(quote: Quote, left: string, right: string): number | undefined {
  const { text, before = '', after = '' } = quote;
  const [ahead, behind] = [common(left, before, 'end'), common(right, after, 'start')];
  const isSame =
    text.length >= LONG ||
    (before === '' && after === '') ||
    (before !== '' && ahead >= Math.min(ENOUGH, before.length)) ||
    (after !== '' && behind >= Math.min(ENOUGH, after.length));
  return isSame ? ahead + behind : undefined;
}

/**
 * Where a quote is in a text, as `[start, end]`, or nothing when it is not there any more. White space does not
 * count, as lines break elsewhere in a newer file. Of several places it is the one with the same words around
 * it. A short quote whose surroundings are all different is taken for another one.
 */
export function findQuote(text: string, quote: Quote): [start: number, end: number] | undefined {
  const { units, places } = squeezed(text);
  const words = squeezed(quote.text).units;
  const bare: Quote = {
    text: words,
    before: squeezed(quote.before ?? '').units,
    after: squeezed(quote.after ?? '').units,
  };
  if (words === '') return undefined;
  let best: { at: number; score: number } | undefined;
  // oxlint-disable-next-line no-restricted-syntax -- looks for the next place after this one
  for (let at = units.indexOf(words); at !== -1; at = units.indexOf(words, at + 1)) {
    const end = at + words.length;
    const score = likeness(
      bare,
      units.slice(Math.max(0, at - AROUND), at),
      units.slice(end, end + AROUND),
    );
    if (score !== undefined && (best === undefined || score > best.score)) best = { at, score };
  }
  if (best === undefined) return undefined;
  const [start, last] = [places[best.at], places[best.at + words.length - 1]];
  return start === undefined || last === undefined ? undefined : [start, last + 1];
}
