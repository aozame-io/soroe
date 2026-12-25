/**
 * A comment on words of a file finds them again in a newer file. What is saved is the words and up to 32
 * characters on each side (`quoteAt`); `findQuote` looks for them.
 *
 *   "Orders grew by [12%] over" → a paragraph is put before it, lines break elsewhere → still at that "12%"
 *   the same text without the paragraph that had it → not found, although another "12%" may be there
 *
 * The expected places are not found by searching: the newer text is put together here around the old one,
 * from characters that are not in it, so where the words start is known while it is built.
 *
 * Not covered: words of which only the surroundings changed on one side; tests/ui/files/quotes.test.ts has examples.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, string, tuple } from 'fast-check';

import { findQuote, quoteAt } from '../../../packages/ui/jsx/lib/quotes';
import { range } from '../../range';
import { oracle } from '../oracle';

/** Letters that repeat a lot, so that the same words stand in several places, with characters of two units. */
const OLD = string({
  unit: constantFrom('a', 'b', '1', '%', ' ', '\n', '期', '😀'),
  minLength: 1,
  maxLength: 120,
});
/** What a newer file has besides: none of the characters above. */
const NEW = string({ unit: constantFrom('x', 'y', '。', '\n', ' '), maxLength: 60 });

type Same = [text: string, from: number, length: number];

oracle<Same>({
  law: 'For every text and every part of it, a saved quote is found in the same text, with the same words',
  authority:
    'docs/ui/components/comments.md "In a newer file": words that are still there are found again',
  inputs: tuple(OLD, integer({ min: 0, max: 119 }), integer({ min: 1, max: 60 })),
  edges: [
    ['', 0, 1],
    ['  \n ', 0, 4],
    ['a', 0, 1],
    // The same words twice with nothing around them that tells them apart
    ['a a', 2, 1],
    ['😀😀', 1, 2],
  ],
  check: async ([text, from, length]) => {
    const quote = quoteAt(text, from, from + length);
    const words = text.slice(from, from + length).trim();
    expect(quote?.text ?? '').toBe(words);
    if (quote !== undefined) {
      const found = findQuote(text, quote);
      expect(found).toBeDefined();
      // Of equal places it may be another one, but never other words
      const bare = (part: string): string => part.replaceAll(/\s/gu, '');
      expect(bare(text.slice(...(found ?? [0, 0])))).toBe(bare(words));
    }
    await Promise.resolve();
  },
});

type Moved = [before: string, words: string, after: string, added: string[], breaks: number];

oracle<Moved>({
  law: 'For every newer text, words that stand once in it are found where they are now, wherever the lines break',
  authority:
    'docs/ui/components/comments.md "In a newer file": text that was added before or after does not matter, and neither does where the lines break',
  inputs: tuple(
    string({ unit: constantFrom('a', 'b', ' ', '期'), minLength: 0, maxLength: 50 }),
    string({ unit: constantFrom('1', '2', '%'), minLength: 1, maxLength: 40 }),
    string({ unit: constantFrom('a', 'b', ' ', '期'), minLength: 0, maxLength: 50 }),
    array(NEW, { minLength: 2, maxLength: 2 }),
    integer({ min: 1, max: 9 }),
  ),
  edges: [
    ['', '1', '', ['', ''], 1],
    ['a', '1', '', ['x', ''], 1],
    ['', '12', 'b', ['', 'y'], 1],
    // Nothing on one side but white space
    [' ', '1', ' a', ['x', 'x'], 2],
  ],
  check: async ([before, words, after, added, breaks]) => {
    const old = before + words + after;
    const quote = quoteAt(old, before.length, before.length + words.length);
    if (quote === undefined) throw new Error('the words are not empty');
    // A line end after every few characters of the old text
    let [text, start, end] = [added[0] ?? '', -1, -1];
    range(0, old.length).forEach((i) => {
      if (i > 0 && i % breaks === 0) text += '\n';
      if (i === before.length) start = text.length;
      text += old.charAt(i);
      if (i === before.length + words.length - 1) end = text.length;
    });
    expect(findQuote(text + (added[1] ?? ''), quote)).toEqual([start, end]);
    await Promise.resolve();
  },
});

type Gone = [before: string, words: string, after: string, other: string];

oracle<Gone>({
  law: 'For every text without the words, or with short words in other surroundings, nothing is found',
  authority:
    'docs/ui/components/comments.md "In a newer file": a comment is never moved to a place that only looks the same',
  inputs: tuple(
    string({ unit: constantFrom('a', 'b', '期'), minLength: 8, maxLength: 50 }),
    string({ unit: constantFrom('1', '2', '%'), minLength: 1, maxLength: 20 }),
    string({ unit: constantFrom('a', 'b', '期'), minLength: 8, maxLength: 50 }),
    NEW,
  ),
  edges: [
    ['aaaaaaaa', '1', 'aaaaaaaa', ''],
    ['aaaaaaaa', '12%', 'bbbbbbbb', 'x'],
  ],
  check: async ([before, words, after, other]) => {
    const quote = quoteAt(before + words + after, before.length, before.length + words.length);
    if (quote === undefined) throw new Error('the words are not empty');
    expect(findQuote(before + after, quote)).toBeUndefined();
    expect(findQuote(other + words + other, quote)).toBeUndefined();
    await Promise.resolve();
  },
});
