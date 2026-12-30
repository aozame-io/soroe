/** `experimental_indexers` of the config and of addon presets. */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { applyIndexers, toIndexerHook } from '../../src/compile/indexer/customIndexer';
import { buildIndex } from '../../src/compile/indexer/indexer';
import { loadConfig } from '../../src/server/config/config';
import type { ResolvedConfig } from '../../src/server/config/resolvedConfig';

const roots: string[] = [];

async function project(files: Record<string, string>): Promise<ResolvedConfig> {
  const root = await mkdtemp(join(tmpdir(), 'soroe-indexers-'));
  roots.push(root);
  await Promise.all(Object.entries(files).map(([path, text]) => Bun.write(join(root, path), text)));
  return loadConfig(root);
}

afterAll(async () => {
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })));
});

/** An indexer (source text) that makes one story per line of the file. */
const LINES = `{
  test: /\\.lines$/g,
  async createIndex(fileName, { makeTitle }) {
    const names = (await Bun.file(fileName).text()).trim().split('\\n');
    return names.map((exportName) => ({
      type: 'story', exportName, title: makeTitle(), tags: ['line', 'autodocs'], metaTags: ['meta'],
      importPath: \`virtual:lines?\${exportName}\`,
    }));
  },
}`;

const CSF = "export default { title: 'Own', tags: ['a'] };\nexport const One = { tags: ['b'] };\n";

describe('experimental_indexers', () => {
  test('files of another format, with virtual modules', async () => {
    const config = await project({
      'soroe.config.ts': `export default {
        stories: ['src/**/*.{lines,stories.ts}'], renderer: 'vanilla',
        experimental_indexers: (existing) => [...existing, ${LINES}],
      };`,
      'src/deep/A.lines': 'First\nSecondOne\n',
      'src/B.lines': 'Solo',
      'src/C.stories.ts': CSF,
    });
    const { index, files, errors } = await buildIndex(config);
    expect(errors).toEqual([]);
    expect(index.entries['deep-a--second-one']).toMatchObject({
      name: 'Second One',
      title: 'deep/A',
      importPath: 'virtual:lines?SecondOne',
      type: 'story',
      subtype: 'story',
      tags: ['dev', 'test', 'manifest', 'line', 'autodocs'],
    });
    expect(index.entries['deep-a--docs']?.tags).toEqual([
      'dev',
      'test',
      'manifest',
      'meta',
      'autodocs',
    ]);
    expect(index.entries['own--one']?.tags).toEqual(['dev', 'test', 'manifest', 'a', 'b']);
    expect(files).toContain('virtual:lines?Solo');
    // From the cache, and again when the text changes
    expect(await buildIndex(config)).toEqual({ index, files, errors, notes: [] });
    await Bun.write(join(config.root, 'src/B.lines'), 'Other');
    const changed = await buildIndex(config);
    expect(changed.index.entries['b--other']).toBeDefined();
  });

  test('the first match reads the file, and the built-in indexer can be wrapped', async () => {
    const config = await project({
      'soroe.config.ts': `export default {
        renderer: 'vanilla',
        experimental_indexers: (existing) => existing.map((indexer) => ({
          ...indexer,
          createIndex: async (file, options) =>
            (await indexer.createIndex(file, options)).map((e) => ({ ...e, tags: [...e.tags, 'wrapped'] })),
        })),
      };`,
      'src/C.stories.ts': `import preview from './preview';
const meta = preview.meta({ title: 'Own', tags: ['a'] });
export const One = meta.story({});
One.test('works', () => {});
`,
    });
    const { index } = await buildIndex(config);
    expect(index.entries['own--one']?.tags).toEqual(['dev', 'test', 'manifest', 'a', 'wrapped']);
    expect(index.entries['own--one:works']).toMatchObject({ subtype: 'test', parent: 'own--one' });
  });

  test("a preset's hook gets its options and runs before the config's", async () => {
    const config = await project({
      'soroe.config.ts': `export default {
        renderer: 'vanilla', stories: ['src/*'],
        addons: [{ name: './addon/preset.ts', options: { ext: 'zzz' } }],
        experimental_indexers: (existing) => {
          globalThis.soroeSeen = existing.map((i) => String(i.test));
          return existing;
        },
      };`,
      'addon/preset.ts': `export const experimental_indexers = (existing, { ext }) => [
        { test: new RegExp('\\\\.' + ext + '$'), createIndex: async () => [
          { type: 'story', exportName: 'Main', __id: 'custom--id', title: 'Z', name: 'Named', importPath: './src/real.ts' },
        ] },
        ...existing,
      ];`,
      'src/a.zzz': '',
    });
    const { index, files } = await buildIndex(config);
    expect(index.entries['custom--id']).toMatchObject({
      name: 'Named',
      importPath: './src/real.ts',
    });
    expect(files).toEqual([join(config.root, 'src/real.ts')]);
    expect(Reflect.get(globalThis, 'soroeSeen')).toHaveLength(3);
  });

  test('files nobody reads and bad results are reported per file', async () => {
    const config = await project({
      'soroe.config.ts': `export default {
        renderer: 'vanilla', stories: ['src/*'],
        experimental_indexers: [
          { test: /\\.list$/, createIndex: async () => ({}) },
          { test: /\\.entry$/, createIndex: async () => [{ type: 'story' }] },
        ],
      };`,
      'src/a.txt': '',
      'src/b.list': '',
      'src/c.entry': '',
      'src/d.stories.ts': CSF,
    });
    const { index, errors } = await buildIndex(config);
    expect(Object.keys(index.entries)).toEqual(['own--one']);
    expect(errors.toSorted()).toEqual([
      `src/a.txt: No matching indexer found for ${join(config.root, 'src/a.txt')}`,
      'src/b.list: createIndex() must return a list of entries',
      'src/c.entry: an indexer returned an entry without an exportName',
    ]);
  });

  test('a hook must return indexers', async () => {
    expect(toIndexerHook('nope')).toBeUndefined();
    const hook = toIndexerHook(() => [{ test: 'text' }]);
    await expect(applyIndexers([], hook === undefined ? [] : [hook])).rejects.toThrow(
      'experimental_indexers',
    );
  });
});
