/** Laws about the search in the catalog's texts, for any texts and queries. */
import { describe, expect } from 'bun:test';

import { array, boolean, constantFrom, integer, record } from 'fast-check';

import type { SearchPart } from '../../../src/shared/search/parts';
import type { IndexEntry, StoryIndex } from '../../../src/shared/types';
import { textSearch, type Piece } from '../../../src/ui/manager/search/textSearch';
import { oracle } from '../oracle';

const entry = (id: string, title: string): IndexEntry => ({
  id,
  title,
  name: 'Docs',
  exportName: '',
  importPath: `./${id}.mdx`,
  type: 'docs',
  tags: ['dev'],
});

// No word is part of another, so what a query must find is known from the words alone
const word = constantFrom('Color', 'SPACING', '余白', '背景色', 'x-1', 'İzmir');
const page = record({
  title: word,
  heading: array(word, { maxLength: 2 }),
  text: array(word, { maxLength: 60 }),
  spaces: boolean(),
});
/** How someone types a word: in any case, in full-width letters, with either space. */
const typed = record({
  word,
  style: constantFrom('upper', 'lower', 'wide'),
  gap: constantFrom(' ', '\u{3000}', '/'),
});
const widen = (text: string): string =>
  text.replaceAll(/[!-~]/gu, (c) => String.fromCodePoint((c.codePointAt(0) ?? 0) + 0xfe_e0));
const write = ({ word: w, style }: { word: string; style: string }): string => {
  if (style === 'wide') return widen(w);
  // The Turkish letter has no lower case of one character
  return style === 'upper' || w.includes('İ') ? w.toUpperCase() : w.toLowerCase();
};
const plain = (pieces: Piece[]): string => pieces.map((p) => p.text).join('');

describe('search in texts', () => {
  oracle({
    law: 'For every query, the search finds the sections that have every typed word, where words of the title count too but not alone, and no others',
    authority: 'docs/get-started/browse-stories.md, "Search"',
    inputs: record({
      pages: array(page, { maxLength: 6 }),
      query: array(typed, { minLength: 1, maxLength: 3 }),
    }),
    edges: [
      // Japanese has no spaces between words
      {
        pages: [{ title: 'Color', heading: [], text: ['背景色', '余白'], spaces: false }],
        query: [{ word: '余白', style: 'lower', gap: ' ' }],
      },
      // Only in the title: the tree shows it
      {
        pages: [{ title: 'Color', heading: ['x-1'], text: [], spaces: true }],
        query: [{ word: 'Color', style: 'wide', gap: '\u{3000}' }],
      },
    ],
    check: async ({ pages, query }) => {
      const parts = pages.map((p, i): SearchPart => ({
        kind: 'page',
        id: String(i),
        name: p.heading.join(' '),
        text: p.text.join(p.spaces ? ' ' : ''),
      }));
      const index: StoryIndex = {
        v: 5,
        entries: Object.fromEntries(pages.map((p, i) => [String(i), entry(String(i), p.title)])),
      };
      const words = query.map((q) => q.word);
      const expected = pages.flatMap((p, i) => {
        const own = new Set([...p.heading, ...p.text]);
        const all = words.every((w) => own.has(w) || p.title === w);
        return all && words.some((w) => own.has(w)) ? [String(i)] : [];
      });
      const text = query.map((q) => `${write(q)}${q.gap}`).join('');
      const hits = textSearch(parts, () => false)(index, text);
      expect(hits.map((h) => h.entry.id).toSorted()).toEqual(expected);
      hits.forEach((h) => {
        const p = pages[Number(h.entry.id)];
        // What is marked are the words, and nothing of the text is changed
        const shown = [...h.title, ...h.text];
        shown.forEach(({ text: t, hit }) => {
          if (hit) expect(words.some((w) => t.includes(w))).toBe(true);
        });
        expect(shown.some(({ hit }) => hit)).toBe(
          words.some((w) => p?.heading.includes(w) === true || p?.text.includes(w) === true),
        );
        const cut = plain(h.text).replaceAll('…', '');
        expect(parts[Number(h.entry.id)]?.text.includes(cut)).toBe(true);
      });
    },
  });

  oracle({
    law: 'For every place of a word in a long text, the excerpt shows the whole word',
    authority: 'docs/get-started/browse-stories.md, "Search"',
    inputs: record({ before: integer({ min: 0, max: 400 }), after: integer({ min: 0, max: 400 }) }),
    edges: [
      { before: 0, after: 0 },
      { before: 25, after: 400 },
    ],
    check: async ({ before, after }) => {
      const text = `${'あ'.repeat(before)}余白${'い'.repeat(after)}`;
      const index: StoryIndex = { v: 5, entries: { a: entry('a', 'T') } };
      const [hit] = textSearch([{ kind: 'page', id: 'a', name: '', text }], () => false)(
        index,
        '余白',
      );
      expect(hit?.text.filter((p) => p.hit).map((p) => p.text)).toEqual(['余白']);
      expect(plain(hit?.text ?? []).length).toBeLessThanOrEqual(142);
    },
  });
});
