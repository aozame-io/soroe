/** Sidebar order: Storybook 11.0.7's `storySort` and its file order (`fileNameOrder`). */
import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import { sortEntries } from '../../src/shared/csf/storySort';
import type { IndexEntry } from '../../src/shared/types';

const entry = (
  title: string,
  name: string,
  type: IndexEntry['type'] = 'story',
  file = `./src/${title}.stories.ts`,
): IndexEntry => ({
  id: `${title}--${name}`.toLowerCase().replaceAll(/[^a-z\d-]+/gu, '-'),
  title,
  name,
  exportName: name,
  importPath: file,
  type,
  tags: [],
});

describe('storySort (Storybook 11.0.7)', () => {
  // Given in index order: each file's entries in file order, the docs page first
  const entries = [
    entry('Patterns/Login', 'Empty'),
    entry('Components/Button', 'Docs', 'docs'),
    entry('Components/Button', 'Primary'),
    entry('Components/Badge', 'Zeta'),
    entry('Components/Badge', 'Alpha'),
    entry('Intro', 'Welcome', 'docs', './docs/Intro.mdx'),
  ];
  const names = (xs: IndexEntry[]): string[] => xs.map((e) => `${e.title}:${e.name}`);

  test('no storySort: by file path, and in file order within a file', () => {
    expect(names(sortEntries(entries))).toEqual([
      'Intro:Welcome',
      'Components/Badge:Zeta',
      'Components/Badge:Alpha',
      'Components/Button:Docs',
      'Components/Button:Primary',
      'Patterns/Login:Empty',
    ]);
  });

  test('method "configure" (the default) keeps the file order of unlisted titles', () => {
    expect(names(sortEntries(entries, {}))).toEqual(names(sortEntries(entries)));
    expect(names(sortEntries(entries, { method: 'configure' }))).toEqual(
      names(sortEntries(entries)),
    );
  });

  test('alphabetical: titles by name, stories of one title still in file order', () => {
    expect(names(sortEntries(entries, { method: 'alphabetical' }))).toEqual([
      'Components/Badge:Zeta',
      'Components/Badge:Alpha',
      'Components/Button:Docs',
      'Components/Button:Primary',
      'Intro:Welcome',
      'Patterns/Login:Empty',
    ]);
  });

  test('includeNames sorts the stories of a title too', () => {
    const sorted = sortEntries(entries, { method: 'alphabetical', includeNames: true });
    expect(names(sorted).slice(0, 2)).toEqual(['Components/Badge:Alpha', 'Components/Badge:Zeta']);
  });

  test('numbers compare as numbers, accents count but case does not', () => {
    const items = ['Item 10', 'Item 2', 'item 1', 'Éclair', 'Eclair'].map((t) => entry(t, 'A'));
    expect(names(sortEntries(items, { method: 'alphabetical' }))).toEqual([
      'Eclair:A',
      'Éclair:A',
      'item 1:A',
      'Item 2:A',
      'Item 10:A',
    ]);
    // Same name but for case: equal, so the file order decides
    const cased = [entry('a', 'A', 'story', './2.ts'), entry('A', 'A', 'story', './1.ts')];
    expect(names(sortEntries(cased, { method: 'alphabetical' }))).toEqual(['A:A', 'a:A']);
  });

  test('locales', () => {
    const cyrillic = [entry('Г', 'A', 'story', './1.ts'), entry('Б', 'A', 'story', './2.ts')];
    expect(names(sortEntries(cyrillic, { method: 'alphabetical', locales: 'ru-RU' }))).toEqual([
      'Б:A',
      'Г:A',
    ]);
  });

  test('order with nested levels and a wildcard', () => {
    const sorted = sortEntries(entries, {
      order: ['Intro', '*', 'Components', ['Button', '*']],
      method: 'alphabetical',
    });
    expect(names(sorted)).toEqual([
      'Intro:Welcome',
      'Patterns/Login:Empty',
      'Components/Button:Docs',
      'Components/Button:Primary',
      'Components/Badge:Zeta',
      'Components/Badge:Alpha',
    ]);
  });

  test('the array after "*" orders the children of every unlisted name', () => {
    const nested = [
      entry('Forms/Zed', 'A'),
      entry('Forms/Overview', 'A'),
      entry('Layout/Grid', 'A'),
      entry('Layout/Overview', 'A'),
    ];
    expect(names(sortEntries(nested, { order: ['*', ['Overview', '*']] }))).toEqual([
      'Forms/Overview:A',
      'Forms/Zed:A',
      'Layout/Overview:A',
      'Layout/Grid:A',
    ]);
  });

  test('names missing from an order without "*" go after the listed ones', () => {
    expect(names(sortEntries(entries, { order: ['Patterns'] }))).toEqual([
      'Patterns/Login:Empty',
      'Intro:Welcome',
      'Components/Badge:Zeta',
      'Components/Badge:Alpha',
      'Components/Button:Docs',
      'Components/Button:Primary',
    ]);
  });

  test('a shorter title comes first, and spaces around "/" do not count', () => {
    const nested = [entry('Forms / Input', 'Basic'), entry('Forms', 'Zz')];
    expect(names(sortEntries(nested, { method: 'alphabetical' }))).toEqual([
      'Forms:Zz',
      'Forms / Input:Basic',
    ]);
    expect(names(sortEntries(nested, { order: ['Forms', ['Input']] }))).toEqual([
      'Forms:Zz',
      'Forms / Input:Basic',
    ]);
  });

  test('the order array on its own', () => {
    expect(names(sortEntries(entries, ['Patterns', 'Intro'])).slice(0, 2)).toEqual([
      'Patterns/Login:Empty',
      'Intro:Welcome',
    ]);
  });

  test('a compare function sees the entries in file order', () => {
    const sorted = sortEntries(entries, (a, b) => b.title.localeCompare(a.title));
    expect(names(sorted)).toEqual([
      'Patterns/Login:Empty',
      'Intro:Welcome',
      'Components/Button:Docs',
      'Components/Button:Primary',
      'Components/Badge:Zeta',
      'Components/Badge:Alpha',
    ]);
  });
});

test('without storySort, entries follow the stories patterns, then each pattern by path (as Storybook)', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soroe-file-order-'));
  try {
    await Bun.write(
      join(root, 'soroe.config.ts'),
      "export default { renderer: 'vanilla', stories: ['lib/**/*.stories.ts', 'app/**/*.stories.ts'] };",
    );
    const files = {
      'app/A.stories.ts': 'Alpha',
      'lib/Z.stories.ts': 'Zulu',
      'lib/Y.stories.ts': 'Yankee',
    };
    await Promise.all(
      Object.entries(files).map(([file, title]) =>
        Bun.write(join(root, file), `export default { title: '${title}' };\nexport const S = {};`),
      ),
    );
    const { index } = await buildIndex(await loadConfig(root));
    expect(Object.values(index.entries).map((e) => e.title)).toEqual(['Yankee', 'Zulu', 'Alpha']);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

describe('storySorts in the config (Storybook 11.1)', () => {
  const titlesWith = async (config: string): Promise<string[]> => {
    const root = await mkdtemp(join(tmpdir(), 'soroe-story-sorts-'));
    try {
      await Bun.write(
        join(root, 'soroe.config.ts'),
        `export default { renderer: 'vanilla', stories: ['src/**/*.stories.ts'], ${config} };`,
      );
      const files = { a: 'Zulu', b: 'Intro', c: 'Alpha', d: 'Mike' };
      await Promise.all(
        Object.entries(files).map(([file, title]) =>
          Bun.write(
            join(root, `src/${file}.stories.ts`),
            `export default { title: '${title}' };\nexport const S = {};`,
          ),
        ),
      );
      const { index } = await buildIndex(await loadConfig(root));
      return Object.values(index.entries).map((e) => e.title);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  };

  test('each sorter orders what those before it leave equal', async () => {
    const sorts = "storySorts: [{ order: ['Intro'] }, { method: 'alphabetical' }]";
    expect(await titlesWith(sorts)).toEqual(['Intro', 'Alpha', 'Mike', 'Zulu']);
  });

  test('an order array and a function are sorters as well; what is not one is left out', async () => {
    const sorts =
      "storySorts: [['Mike'], 5, (a, b) => (a.title === 'Zulu' ? -1 : b.title === 'Zulu' ? 1 : 0)]";
    expect(await titlesWith(sorts)).toEqual(['Mike', 'Zulu', 'Intro', 'Alpha']);
  });

  test('storySort comes first; a function is given it and returns the whole list', async () => {
    const after = "storySort: ['Mike'], storySorts: [{ method: 'alphabetical' }]";
    expect(await titlesWith(after)).toEqual(['Mike', 'Alpha', 'Intro', 'Zulu']);
    const before =
      "storySort: ['Mike'], storySorts: (existing) => [{ order: ['Zulu'] }, ...existing]";
    expect(await titlesWith(before)).toEqual(['Zulu', 'Mike', 'Intro', 'Alpha']);
    expect(await titlesWith("storySort: ['Mike'], storySorts: 'no'")).toEqual([
      'Mike',
      'Zulu',
      'Intro',
      'Alpha',
    ]);
  });
});
