/** Where comments are in a text: the lines they are about, also after the text has changed. */
import { findQuote, quoteAt, type Quote } from '#soroe-ui';

/** Lines that follow each other, and the number of the first. */
type Piece = { first: number; text: string };

/** What a comment keeps of its place, in every viewer of this package. */
export type LinePlace = {
  /** The number of the first line. */
  line: number;
  /** The text of the lines, which finds them again when the file has changed. */
  quote?: Quote;
};

/** From this line to that one, both included. */
export type LineSpan = readonly [first: number, last: number];

/** One text of the file: all of it, or the pieces of it that a patch has. */
export type Sheet = {
  /** The lines as a quotation. Undefined where they are empty. */
  quoteOf: (span: LineSpan) => Quote | undefined;
  /** The lines of a place as they are numbered now, or nothing when they are gone. */
  find: (place: LinePlace) => LineSpan | undefined;
};

/** How many lines a quotation has. */
export const heightOf = (quote: Quote | undefined): number =>
  1 + (quote?.text.replaceAll(/[^\n]/gu, '').length ?? 0);

const isAlike = (a: Quote, b: Quote): boolean =>
  a.text === b.text && a.before === b.before && a.after === b.after;

export function sheetOf(pieces: readonly Piece[]): Sheet {
  const text = pieces.map((piece) => piece.text).join('\n');
  /** The number of each line, and where it begins. */
  const numbers: number[] = [];
  const starts: number[] = [];
  let from = 0;
  for (const piece of pieces)
    for (const [at, line] of piece.text.split('\n').entries()) {
      numbers.push(piece.first + at);
      starts.push(from);
      from += line.length + 1;
    }

  const quoteOf = ([first, last]: LineSpan): Quote | undefined => {
    const [start, end] = [numbers.indexOf(first), numbers.indexOf(last)];
    if (start === -1 || end === -1) return undefined;
    return quoteAt(text, starts[start] ?? 0, (starts[end + 1] ?? text.length + 1) - 1);
  };
  const lineAt = (offset: number): number =>
    numbers[starts.findLastIndex((start) => start <= offset)] ?? 0;
  return {
    quoteOf,
    find({ line, quote }) {
      if (quote === undefined) return numbers.includes(line) ? [line, line] : undefined;
      // Most often nothing has moved, and a long text need not be searched
      const last = line + heightOf(quote) - 1;
      const same = quoteOf([line, last]);
      if (same !== undefined && isAlike(same, quote)) return [line, last];
      // Then it has moved with all that is around it: nothing can be more alike, and this is found at once
      const { before = '', after = '' } = quote;
      const whole = text.indexOf(before + quote.text + after);
      const start = whole + before.length;
      const found = whole === -1 ? findQuote(text, quote) : [start, start + quote.text.length];
      return found === undefined ? undefined : [lineAt(found[0] ?? 0), lineAt((found[1] ?? 1) - 1)];
    },
  };
}
