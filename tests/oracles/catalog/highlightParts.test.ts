/**
 * `Highlight` of Soroe UI marks in a text the words that were searched for.
 *
 *   partsOf('A Button', 'button') → 'A ' and the mark 'Button'
 *   partsOf('aaa', ['a', 'aa'])   → the mark 'aa' and the mark 'a': the longer word first
 *   partsOf('a.b', '.')           → 'a', the mark '.', 'b': a word is text, not a pattern
 *
 * Whatever the text and the words are, nothing of the text is lost or added, every mark is one of
 * the words, and no word is left unmarked in what is between the marks.
 *
 * Not covered: letters whose upper and lower case differ in length or by language (ß, İ).
 */
import { expect } from 'bun:test';

import { array, constantFrom, record, string, type Arbitrary } from 'fast-check';

import { partsOf } from '../../../packages/ui/jsx/lib/highlightParts';
import { oracle } from '../oracle';

type Search = { text: string; words: string[] };

const letters = constantFrom(...String.raw`abAB .*+?()[]\|^$`.split(''));
const searches: Arbitrary<Search> = record({
  text: string({ unit: letters, maxLength: 12 }),
  words: array(string({ unit: letters, maxLength: 3 }), { maxLength: 3 }),
});

const lower = (text: string): string => text.toLowerCase();

oracle<Search>({
  law: 'for every text and words, the pieces are the text again, every mark is a word, and no word is left between the marks',
  authority:
    'docs/ui/components/data.md ("Highlight") and the comment on partsOf in packages/ui/jsx/lib/highlightParts.ts',
  inputs: searches,
  edges: [
    { text: '', words: ['a'] },
    { text: 'abc', words: [] },
    { text: 'abc', words: [''] },
    { text: 'aaa', words: ['a', 'aa'] },
    { text: 'a.b', words: ['.'] },
    { text: 'A Button', words: ['button'] },
    { text: '(a|b)*', words: ['|', '*', '('] },
    { text: 'ab', words: ['ab', 'AB', 'aB'] },
  ],
  check: async ({ text, words }) => {
    const parts = partsOf(text, words);
    const asked = words.filter((word) => word !== '').map(lower);
    expect(parts.map((part) => part.text).join('')).toBe(text);
    expect(parts.filter((part) => part.text === '')).toEqual([]);
    parts.forEach((part) => {
      if (part.hit) expect(asked).toContain(lower(part.text));
      else expect(asked.filter((word) => lower(part.text).includes(word))).toEqual([]);
    });
  },
});
