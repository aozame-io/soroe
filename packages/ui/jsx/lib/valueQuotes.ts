/**
 * Finds a value again in a newer file: a cell among the others of its row, or what is in an object among its
 * neighbours. As with words in a text (./quotes.ts), the value alone does not tell it: `0` stands in many rows.
 */
import { AROUND, likeness, LONG, quoteAt, type Quote } from './quotes';

/** What stands beside a value in the same row or object, itself included. */
export type Beside = { at: number; count: number; text: (index: number) => string };

/** So much of a long value is kept. */
const MOST = 500;
const BETWEEN = '\t';

/** The beginning of a value, without half of a character that takes two units. */
const headOf = (value: string): string => {
  const text = value.trim();
  return text.length <= MOST ? text : text.slice(0, MOST).replace(/[\uD800-\uDBFF]$/u, '');
};

/** What is saved of a value. Nothing for an empty one. */
export function valueQuote(value: string, { at, count, text }: Beside): Quote | undefined {
  const own = headOf(value);
  let [before, after] = ['', ''];
  // oxlint-disable-next-line no-restricted-syntax -- takes neighbors only until there are enough letters
  for (let i = at - 1; i >= 0 && before.length < AROUND; i -= 1)
    before = text(i).slice(-AROUND) + BETWEEN + before;
  // oxlint-disable-next-line no-restricted-syntax -- as above, to the other side
  for (let i = at + 1; i < count && after.length < AROUND; i += 1)
    after += BETWEEN + text(i).slice(0, AROUND);
  return quoteAt(before + own + after, before.length, before.length + own.length);
}

export const isSameQuote = (a: Quote | undefined, b: Quote): boolean =>
  a !== undefined && a.text === b.text && a.before === b.before && a.after === b.after;

/** A value that is not where it was. */
export type Sought<Where> = {
  quote: Quote;
  /** Whether it can be there at all: under the same key. */
  fits: (where: Where) => boolean;
  /** How far that is from where it was. Of two equal ones the nearer is taken. */
  far: (where: Where) => number;
};

type Found<Where> = { where: Where; score: number; far: number; others: number };

/**
 * Looks for several values in one pass through a file: `offer` takes each value in it, and `found` gives
 * where they are, in the order they were asked for.
 */
export function seekValues<Where>(sought: readonly Sought<Where>[]): {
  offer: (value: string, where: Where, beside: () => Beside) => void;
  found: () => (Where | undefined)[];
} {
  const byText = new Map<string, number[]>();
  sought.forEach(({ quote }, i) => {
    byText.set(quote.text, [...(byText.get(quote.text) ?? []), i]);
  });
  const best: (Found<Where> | undefined)[] = sought.map(() => undefined);
  return {
    offer(value, where, beside) {
      const asked = byText.get(headOf(value));
      if (asked === undefined) return;
      const here = valueQuote(value, beside());
      asked.forEach((i) => {
        const one = sought[i];
        if (one === undefined || !one.fits(where)) return;
        const score = likeness(one.quote, here?.before ?? '', here?.after ?? '');
        if (score === undefined) return;
        const [far, known] = [one.far(where), best[i]];
        const others = known === undefined ? 0 : known.others + 1;
        const isBetter =
          known === undefined || score > known.score || (score === known.score && far < known.far);
        best[i] = isBetter ? { where, score, far, others } : { ...known, others };
      });
    },
    found: () =>
      sought.map(({ quote }, i) => {
        const one = best[i];
        // Nothing stood beside it, and there are several: which one it was cannot be told
        const isGuess =
          quote.before === undefined && quote.after === undefined && quote.text.length < LONG;
        return isGuess && (one?.others ?? 0) > 0 ? undefined : one?.where;
      }),
  };
}
