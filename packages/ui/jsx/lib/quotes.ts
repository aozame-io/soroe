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
const AROUND = 32;
/** So many characters beside it must be the same, on one side at least, for a short quote to be the same one. */
const ENOUGH = 8;
/** A quote this long is told by itself. */
const LONG = 24;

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
  for (let i = 0; i < most; i += 1) {
    const [x, y] = from === 'start' ? [i, i] : [a.length - 1 - i, b.length - 1 - i];
    if (a[x] !== b[y]) return i;
  }
  return most;
}

/**
 * Where a quote is in a text, as `[start, end]`, or nothing when it is not there any more. White space does not
 * count, as lines break elsewhere in a newer file. Of several places it is the one with the same words around
 * it. A short quote whose surroundings are all different is taken for another one.
 */
export function findQuote(text: string, quote: Quote): [start: number, end: number] | undefined {
  const { units, places } = squeezed(text);
  const [words, before, after] = [
    squeezed(quote.text).units,
    squeezed(quote.before ?? '').units,
    squeezed(quote.after ?? '').units,
  ];
  if (words === '') return undefined;
  const isAlone = before === '' && after === '';
  let best: { at: number; score: number } | undefined;
  for (let at = units.indexOf(words); at !== -1; at = units.indexOf(words, at + 1)) {
    const left = common(units.slice(Math.max(0, at - AROUND), at), before, 'end');
    const end = at + words.length;
    const right = common(units.slice(end, end + AROUND), after, 'start');
    const isSame =
      isAlone ||
      words.length >= LONG ||
      (before !== '' && left >= Math.min(ENOUGH, before.length)) ||
      (after !== '' && right >= Math.min(ENOUGH, after.length));
    if (isSame && (best === undefined || left + right > best.score))
      best = { at, score: left + right };
  }
  if (best === undefined) return undefined;
  const [start, last] = [places[best.at], places[best.at + words.length - 1]];
  return start === undefined || last === undefined ? undefined : [start, last + 1];
}
