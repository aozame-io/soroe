/** Laws about the order of the sidebar and its search, for any titles and names. */
import { describe, expect } from 'bun:test';

import {
  array,
  constant,
  constantFrom,
  integer,
  record,
  shuffledSubarray,
  uniqueArray,
  type Arbitrary,
} from 'fast-check';

import { filterEntries, leafOrder } from '../../../src/client/manager/sidebar/sidebarTree';
import { sortEntries, type StorySortOrder } from '../../../src/csf/storySort';
import { analyzeCsf } from '../../../src/indexer/csfIndexer';
import type { IndexEntry, StoryIndex } from '../../../src/types';
import { oracle } from '../oracle';

const entry = (title: string, name: string, tags: string[] = []): IndexEntry => ({
  id: `${title}--${name}`,
  title,
  name,
  exportName: name,
  importPath: `./${title}.stories.ts`,
  type: 'story',
  tags,
});
const indexOf = (entries: IndexEntry[]): StoryIndex => ({
  v: 5,
  entries: Object.fromEntries(entries.map((e) => [e.id, e])),
});

/** A sidebar as someone would draw it: titles in the order they should appear. */
type Branch = { name: string; children: Branch[] };
const titlesOf = (branches: Branch[], above = ''): string[] =>
  branches.flatMap((b) => [`${above}${b.name}`, ...titlesOf(b.children, `${above}${b.name}/`)]);
const orderOf = (branches: Branch[]): StorySortOrder =>
  branches.flatMap((b) => [b.name, orderOf(b.children)]);

const names = constantFrom('Button', 'button', 'Item 2', 'Item 10', '通常', 'Forms', 'A');
const level = (children: Arbitrary<Branch[]>): Arbitrary<Branch[]> =>
  uniqueArray(record({ name: names, children }), { maxLength: 4, selector: (b) => b.name });
const sidebar = level(level(level(constant([]))));

describe('order', () => {
  oracle({
    law: 'For every sidebar, a storySort order that lists it puts the titles in that order, whatever order the files are in',
    authority: 'docs/configure/sidebar-and-urls.md, "Order"',
    inputs: sidebar.chain((drawn) => {
      const titles = titlesOf(drawn);
      return shuffledSubarray(titles, { minLength: titles.length }).map((files) => ({
        drawn,
        files,
      }));
    }),
    edges: [
      {
        drawn: [{ name: 'Forms', children: [{ name: 'A', children: [] }] }],
        files: ['Forms/A', 'Forms'],
      },
    ],
    check: async ({ drawn, files }) => {
      const sorted = sortEntries(
        files.map((title) => entry(title, 'Primary')),
        { order: orderOf(drawn) },
        files.map((title) => `./${title}.stories.ts`),
      );
      expect(sorted.map((e) => e.title)).toEqual(titlesOf(drawn));
    },
  });

  oracle({
    law: 'For every story file, stories are listed as written, or as __namedExportsOrder lists them, with their own names and tags',
    authority: 'docs/configure/sidebar-and-urls.md, "Order"; __namedExportsOrder as in Storybook',
    inputs: uniqueArray(constantFrom('Zeta', 'Alpha', 'Primary', '_Private', '__Odd', '通常'), {
      minLength: 1,
    }).chain((written) =>
      record({
        written: constantFrom(written),
        named: shuffledSubarray(written, { minLength: written.length }),
      }),
    ),
    edges: [{ written: ['Zeta', 'Alpha'], named: ['Alpha', 'Zeta'] }],
    check: async ({ written, named }) => {
      const code = [
        `export default { title: 'T' };`,
        ...written.map((key) => `export const ${key} = { name: '${key}!', tags: ['${key}'] };`),
      ].join('\n');
      const list = `\nexport const __namedExportsOrder = ${JSON.stringify(named)};`;
      const listed = (source: string): string[][] =>
        analyzeCsf(source, 'T.stories.ts', 'T.stories.ts').stories.map((s) => [
          s.name,
          s.tags.join(','),
        ]);
      expect(listed(code)).toEqual(written.map((key) => [`${key}!`, key]));
      expect(listed(code + list)).toEqual(named.map((key) => [`${key}!`, key]));
    },
  });

  const top = uniqueArray(constantFrom('Intro', 'Forms/A', 'Forms/B', 'Data', 'Pages/X', 'Ref/A'));
  oracle({
    law: 'For every index, the sidebar lists titles without a group first, then the roots, then composed catalogs, each in index order',
    authority:
      "Storybook's sidebar (transformStoryIndexToStoriesHash) and docs/sharing/composition.md",
    inputs: top,
    edges: [['Ref/A', 'Forms/A', 'Intro', 'Pages/X', 'Forms/B']],
    check: async (titles) => {
      const index = indexOf(titles.map((title) => entry(title, 'Primary')));
      const ref = titles.filter((title) => title.startsWith('Ref/'));
      const single = titles.filter((title) => !title.includes('/'));
      // Roots in order of appearance, each with its own titles together
      const heads = [...new Set(titles.flatMap((title) => /^(?:Forms|Pages)/u.exec(title) ?? []))];
      const inRoots = heads.flatMap((head) => titles.filter((t) => t.startsWith(`${head}/`)));
      const shown = leafOrder(index, { plainGroups: new Set(['Ref']) }).map((e) => e.title);
      expect(shown).toEqual([...single, ...inRoots, ...ref]);
      // Without section headers every top-level title keeps its place in the index
      const firsts = (list: string[]): string[] => [
        ...new Set(list.map((t) => t.split('/')[0] ?? '')),
      ];
      const folders = leafOrder(index, { showRoots: false }).map((e) => e.title);
      expect(firsts(folders)).toEqual(firsts(titles));
    },
  });
});

describe('search', () => {
  // No word is part of another, so what a query must find is known from the words alone
  const word = constantFrom('Button', 'FORM', 'login', '通常', 'Éclair', 'x-1');
  const story = record({
    title: array(word, { minLength: 1, maxLength: 3 }),
    name: array(word, { minLength: 1, maxLength: 2 }),
    tags: array(constantFrom('dev', 'test', 'login', 'Button')),
    slash: constantFrom('/', ' / '),
  });
  /** How someone types a word: the whole or the start of it, in any case. */
  const typed = record({
    word,
    length: integer({ min: 1, max: 6 }),
    upper: constantFrom(true, false),
    gap: constantFrom(' ', '/', ' / ', '  '),
  });

  oracle({
    law: 'For every query, the search finds the entries whose title or story name has every typed word, in any order or case, and no others',
    authority: 'docs/get-started/browse-stories.md: "The search matches titles and story names"',
    inputs: record({
      stories: array(story, { maxLength: 6 }),
      query: array(typed, { minLength: 1, maxLength: 3 }),
    }),
    edges: [
      // a title as the docs write it
      {
        stories: [{ title: ['FORM', 'Button'], name: ['login'], tags: [], slash: '/' }],
        query: [
          { word: 'FORM', length: 6, upper: false, gap: '/' },
          { word: 'Button', length: 6, upper: false, gap: '/' },
        ],
      },
      // a word that is only a tag
      {
        stories: [{ title: ['FORM'], name: ['x-1'], tags: ['login'], slash: '/' }],
        query: [{ word: 'login', length: 6, upper: false, gap: ' ' }],
      },
    ],
    check: async ({ stories, query }) => {
      const entries = stories.map((s, i) => ({
        ...entry(s.title.join(s.slash), s.name.join(' '), s.tags),
        id: String(i),
      }));
      const text = query
        .map((q) => {
          const start = q.word.slice(0, q.length);
          return `${q.upper ? start.toUpperCase() : start.toLowerCase()}${q.gap}`;
        })
        .join('');
      const expected = stories.flatMap((s, i) =>
        query.every((q) =>
          [...s.title, ...s.name].some((w) =>
            w.toLowerCase().includes(q.word.slice(0, q.length).toLowerCase()),
          ),
        )
          ? [String(i)]
          : [],
      );
      expect([...(filterEntries(indexOf(entries), text) ?? [])]).toEqual(expected);
    },
  });
});
