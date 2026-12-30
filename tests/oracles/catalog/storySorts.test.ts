/**
 * `storySorts` lists several sorters. Each one only decides the order of the entries that the
 * sorters before it consider equal, and entries that no sorter tells apart stay in file order.
 *
 *   storySorts: [{ order: ['Intro', 'Components'] }, { method: 'alphabetical' }]
 *     → Intro and Components first, the alphabet only among the rest
 *
 * The expected order needs no sorter: every entry gets one number per sorter (what that sorter looks
 * at), then its file and its place in the file, and the rows of numbers are put in order.
 *
 * Not covered: what one sorter does on its own (nested `order`, `*`, `includeNames`), which
 * tests/indexer/storySort.test.ts checks with examples.
 */
import { expect } from 'bun:test';

import {
  array,
  constantFrom,
  integer,
  oneof,
  record,
  shuffledSubarray,
  type Arbitrary,
} from 'fast-check';

import { sortEntriesBy, type StorySort } from '../../../src/shared/csf/storySort';
import type { IndexEntry } from '../../../src/shared/types';
import { oracle } from '../oracle';

const TITLES = ['Alpha', 'Beta', 'Gamma'] as const;
type Title = (typeof TITLES)[number];
type Row = { title: Title; file: number; weight: number; size: number };
/** What a sorter looks at: a number of the entry (also backwards), or where its title is in a list. */
type Sorter = { by: 'weight' | 'size' | 'lighter' } | { order: Title[] };
type Case = { rows: Row[]; sorters: Sorter[] };

const rows: Arbitrary<Row[]> = array(
  record({
    title: constantFrom(...TITLES),
    file: integer({ min: 0, max: 4 }),
    weight: integer({ min: 0, max: 2 }),
    size: integer({ min: 0, max: 2 }),
  }),
  { maxLength: 12 },
);
const sorter: Arbitrary<Sorter> = oneof(
  constantFrom<Sorter[]>({ by: 'weight' }, { by: 'size' }, { by: 'lighter' }),
  shuffledSubarray([...TITLES], { minLength: TITLES.length }).map((order): Sorter => ({ order })),
);
const cases: Arbitrary<Case> = record({ rows, sorters: array(sorter, { maxLength: 4 }) });

/** The number a sorter gives an entry: smaller comes first. */
function numberOf(s: Sorter, row: Row): number {
  if ('order' in s) return s.order.indexOf(row.title);
  if (s.by === 'lighter') return -row.weight;
  return row[s.by];
}

const entryOf = (row: Row, i: number): IndexEntry => ({
  id: `e-${String(i)}`,
  title: row.title,
  name: `${String(row.weight)}/${String(row.size)}`,
  exportName: `E${String(i)}`,
  importPath: `./f${String(row.file)}.stories.ts`,
  type: 'story',
  tags: [],
});

/** The sorter as the config takes it. The numbers are read back from the entry's name. */
function configOf(s: Sorter): StorySort {
  if ('order' in s) return { order: s.order };
  const at = s.by === 'size' ? 1 : 0;
  const read = (e: IndexEntry): number =>
    Number(e.name.split('/')[at]) * (s.by === 'lighter' ? -1 : 1);
  return (a, b) => read(a) - read(b);
}

oracle<Case>({
  law: 'for every list of sorters, a later one only orders what the earlier ones leave equal',
  authority:
    'Storybook 11.1 docs, api/main-config/main-config-story-sorts: "When a sorter considers two stories equal, the next sorter decides their order."',
  inputs: cases,
  edges: [
    { rows: [], sorters: [{ by: 'weight' }] },
    // No sorter: the file order
    {
      rows: [
        { title: 'Beta', file: 2, weight: 0, size: 0 },
        { title: 'Alpha', file: 1, weight: 2, size: 2 },
      ],
      sorters: [],
    },
    // The second sorter must not undo the first
    {
      rows: [
        { title: 'Alpha', file: 0, weight: 1, size: 0 },
        { title: 'Beta', file: 0, weight: 0, size: 2 },
        { title: 'Gamma', file: 0, weight: 0, size: 1 },
      ],
      sorters: [{ by: 'weight' }, { by: 'size' }],
    },
    // An order list first, then a number, then the same number backwards (which changes nothing)
    {
      rows: [
        { title: 'Alpha', file: 1, weight: 0, size: 0 },
        { title: 'Gamma', file: 0, weight: 2, size: 0 },
        { title: 'Gamma', file: 0, weight: 1, size: 0 },
        { title: 'Beta', file: 3, weight: 1, size: 1 },
      ],
      sorters: [{ order: ['Gamma', 'Beta', 'Alpha'] }, { by: 'weight' }, { by: 'lighter' }],
    },
    // All equal for every sorter: the files, and the order within a file
    {
      rows: [
        { title: 'Alpha', file: 3, weight: 1, size: 1 },
        { title: 'Alpha', file: 0, weight: 1, size: 1 },
        { title: 'Alpha', file: 3, weight: 1, size: 1 },
      ],
      sorters: [{ by: 'size' }, { by: 'weight' }],
    },
  ],
  check: async ({ rows: given, sorters }) => {
    const keyed = given.map((row, i) => ({
      id: `e-${String(i)}`,
      key: [...sorters.map((s) => numberOf(s, row)), row.file, i],
    }));
    const expected = keyed
      .toSorted((a, b) => {
        const at = a.key.findIndex((n, k) => n !== b.key[k]);
        return at === -1 ? 0 : (a.key[at] ?? 0) - (b.key[at] ?? 0);
      })
      .map((k) => k.id);
    const sorted = sortEntriesBy(given.map(entryOf), sorters.map(configOf));
    expect(sorted.map((e) => e.id)).toEqual(expected);
    await Promise.resolve();
  },
});
