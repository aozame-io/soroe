/**
 * The docgen of package components kept between builds (src/compile/docgen/packageCache.ts): when it is used,
 * when it is dropped, and what a damaged file does. That a kept result is never out of date, whatever
 * changed in the package, is tests/oracles/catalog/packageDocsCache.test.ts.
 */
import { afterAll, afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readdir, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  compileCacheDir,
  pruneCompileCache,
  resetCompileCache,
} from '../../src/compile/bundler/compileCache';
import { openPackageDocs } from '../../src/compile/docgen/packageCache';
import { forgetPackages } from '../../src/compile/docgen/packageMemos';
import { writeDocgenModules } from '../../src/compile/docgen/sidecar';

const dirs: string[] = [];
afterAll(() => Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))));
// the other test files run without the cache (tests/support/noCompileCache.ts); this one turns it on,
// as on a developer's machine (a CI writes the file only when asked to)
const { CI } = process.env;
beforeEach(() => {
  delete process.env['SOROE_COMPILE_CACHE'];
  delete process.env['CI'];
});
afterEach(() => {
  process.env['SOROE_COMPILE_CACHE'] = 'off';
  if (CI !== undefined) process.env['CI'] = CI;
  resetCompileCache();
});

const FILES = {
  'package.json': '{ "name": "@acme/ui", "version": "1.0.0", "main": "./index.js" }',
  'index.js': 'export const Card = () => null;\n',
  'index.d.ts': "export { Card } from './Card';\nexport { Chip } from './Chip';\n",
  'Card.d.ts':
    "import type { Base } from './base';\n/** A card. */\nexport declare const Card: (props: { title: string } & Base) => null;\n",
  'Chip.d.ts':
    "import type { Base } from './base';\nexport declare const Chip: (props: { label: string } & Base) => null;\nexport declare const helper: number;\n",
  'base.d.ts': 'export interface Base { tone: string }\n',
  'other.js': 'export const Card = () => null;\n',
  'other.d.ts': 'export declare const Card: (props: { other: string }) => null;\n',
};

async function project(): Promise<{ root: string; pkg: string; file: string }> {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'soroe-docs-cache-')));
  dirs.push(root);
  const pkg = join(root, 'node_modules/@acme/ui');
  await mkdir(pkg, { recursive: true });
  await Promise.all(Object.entries(FILES).map(([name, text]) => Bun.write(join(pkg, name), text)));
  return { root, pkg, file: join(compileCacheDir(root), 'docgen-packages.json') };
}

type Doc = { description: string; props: string[] } | undefined;

/** One build: the docgen of `names`, in what is a new process to docgen. */
async function build(root: string, names: readonly string[] = ['Card']): Promise<Doc[]> {
  forgetPackages();
  resetCompileCache();
  const docs = await openPackageDocs(root);
  const out = names.map((name): Doc => {
    const doc = docs.doc('@acme/ui', name, root);
    return doc && { description: doc.info.description, props: Object.keys(doc.info.props) };
  });
  await docs.save();
  return out;
}

type Kept = {
  nodes: unknown[];
  entries: Record<string, { doc: { info: { description: string } } }>;
};
const kept = async (file: string): Promise<Kept> => (await Bun.file(file).json()) as Kept;
/** How many components the file holds. */
async function count(file: string): Promise<number> {
  const stored = await kept(file);
  return Object.keys(stored.entries).length;
}

/** Changes the description in the kept file, so a result that comes from it can be told apart. */
async function mark(file: string): Promise<void> {
  const stored = await kept(file);
  Object.values(stored.entries).forEach((entry) => {
    entry.doc.info.description = 'from the cache';
  });
  await Bun.write(file, JSON.stringify(stored));
}

const CARD = { description: 'A card.', props: ['title', 'tone'] };

test('the second build takes the docgen from the file, until a file it read changes', async () => {
  const { root, pkg, file } = await project();
  expect(await build(root)).toEqual([CARD]);
  await mark(file);
  expect(await build(root)).toEqual([{ ...CARD, description: 'from the cache' }]);
  // nothing was read again, so the file was not written again either
  expect(await build(root)).toEqual([{ ...CARD, description: 'from the cache' }]);
  await Bun.write(join(pkg, 'base.d.ts'), 'export interface Base { tint: string }\n');
  expect(await build(root)).toEqual([{ description: 'A card.', props: ['title', 'tint'] }]);
});

test('an export that is not a component is kept as such, and an unknown package is not looked up', async () => {
  const { root, file } = await project();
  expect(await build(root, ['helper', 'helper'])).toEqual([undefined, undefined]);
  expect(await count(file)).toBe(1);
  expect(await build(root, ['helper'])).toEqual([undefined]);
  forgetPackages();
  const docs = await openPackageDocs(root);
  expect(docs.doc('@acme/none', 'Card', root)).toBeUndefined();
});

test('the file holds what the last build used: less when a story went, more when one came', async () => {
  const { root, file } = await project();
  await build(root, ['Card', 'Chip']);
  expect(await count(file)).toBe(2);
  await mark(file);
  expect(await build(root, ['Card'])).toEqual([{ ...CARD, description: 'from the cache' }]);
  expect(await count(file)).toBe(1);
  // Chip is read now; Card is still the kept one, and stays kept in the file written after it
  const both = await build(root, ['Card', 'Chip']);
  expect(both).toEqual([
    { ...CARD, description: 'from the cache' },
    { description: '', props: ['label', 'tone'] },
  ]);
  expect(await build(root, ['Card', 'Chip'])).toEqual(both);
});

test.each([
  ['not JSON', () => 'not json'],
  ['of another version', (text: string) => text.replace('"version":"', '"version":"0')],
  ['without its lists', () => '{"version":"x"}'],
  [
    'with a run that uses itself',
    (text: string) => {
      const stored = JSON.parse(text) as Kept;
      stored.nodes = stored.nodes.map((_, i) => [[], [i]]);
      return JSON.stringify(stored);
    },
  ],
  [
    'with entries of the wrong shape',
    (text: string) => {
      const stored = JSON.parse(text) as { entries: Record<string, unknown>; nodes: unknown[] };
      Object.keys(stored.entries).forEach((key) => {
        stored.entries[key] = { doc: 1, node: 'x' };
      });
      stored.nodes = ['x'];
      return JSON.stringify(stored);
    },
  ],
  [
    'that points outside its lists',
    (text: string) => {
      const stored = JSON.parse(text) as Kept;
      stored.nodes = stored.nodes.map(() => [[99_999], []]);
      return JSON.stringify(stored);
    },
  ],
])('a file that is %s is not used', async (_, damage) => {
  const { root, file } = await project();
  await build(root);
  await mark(file);
  await Bun.write(file, damage(await Bun.file(file).text()));
  expect(await build(root)).toEqual([CARD]);
});

test('SOROE_COMPILE_CACHE=off reads everything and writes nothing', async () => {
  const { root, file } = await project();
  process.env['SOROE_COMPILE_CACHE'] = 'off';
  expect(await build(root)).toEqual([CARD]);
  expect(await Bun.file(file).exists()).toBe(false);
});

test('a CI uses a file that is there, and writes one only when asked to', async () => {
  const { root, pkg, file } = await project();
  process.env['CI'] = 'true';
  expect(await build(root)).toEqual([CARD]);
  expect(await Bun.file(file).exists()).toBe(false);
  process.env['SOROE_COMPILE_CACHE'] = 'on';
  expect(await build(root)).toEqual([CARD]);
  await mark(file);
  delete process.env['SOROE_COMPILE_CACHE'];
  expect(await build(root)).toEqual([{ ...CARD, description: 'from the cache' }]);
  // what changed is read again, and the file stays as it was
  await Bun.write(join(pkg, 'base.d.ts'), 'export interface Base { tint: string }\n');
  const before = await Bun.file(file).text();
  expect(await build(root)).toEqual([{ description: 'A card.', props: ['title', 'tint'] }]);
  expect(await Bun.file(file).text()).toBe(before);
});

test('a folder that cannot be written only costs the next read', async () => {
  const { root } = await project();
  // a file where the cache folder would be
  await Bun.write(join(root, 'node_modules/.cache'), '');
  expect(await build(root)).toEqual([CARD]);
  expect(await build(root)).toEqual([CARD]);
});

test('a production build keeps the docgen of its package components, and pruning leaves the file', async () => {
  const { root, file } = await project();
  const story = join(root, 'Card.stories.ts');
  await Bun.write(
    story,
    "import { Card } from '@acme/ui';\nexport default { component: Card };\nexport const A = {};\n",
  );
  forgetPackages();
  resetCompileCache();
  const out = await writeDocgenModules(root, join(root, 'cache'), [story], true);
  expect(await Bun.file(out.get(story) ?? '').text()).toContain('"title"');
  await Bun.write(join(compileCacheDir(root), 'stale.json'), '{}');
  await pruneCompileCache(root);
  expect(await readdir(compileCacheDir(root))).toEqual(['docgen-packages.json']);
  expect(await count(file)).toBe(1);
  // the dev server reads a package's components when a story asks: nothing is kept for it
  await rm(file);
  forgetPackages();
  resetCompileCache();
  await writeDocgenModules(root, join(root, 'cache'), [story], false);
  expect(await Bun.file(file).exists()).toBe(false);
});

/** A build in a process of its own: Bun's resolver remembers a package.json for a whole process. */
async function buildInProcess(root: string): Promise<unknown> {
  const code = `
    import { openPackageDocs } from ${JSON.stringify(join(import.meta.dir, '../../src/compile/docgen/packageCache.ts'))};
    const docs = await openPackageDocs(${JSON.stringify(root)});
    const doc = docs.doc('@acme/ui', 'Card', ${JSON.stringify(root)});
    await docs.save();
    console.log(JSON.stringify(Object.keys(doc?.info.props ?? {})));`;
  const { SOROE_COMPILE_CACHE: _, CI: __, ...env } = process.env;
  const run = Bun.spawn([process.execPath, '-e', code], { env, stdout: 'pipe', stderr: 'inherit' });
  const text = await new Response(run.stdout).text();
  expect(await run.exited).toBe(0);
  return JSON.parse(text);
}

test('a package.json that points at other declarations gives their docgen', async () => {
  const { root, pkg, file } = await project();
  expect(await buildInProcess(root)).toEqual(['title', 'tone']);
  expect(await Bun.file(file).exists()).toBe(true);
  await Bun.write(
    join(pkg, 'package.json'),
    '{ "name": "@acme/ui", "version": "2.0.0", "main": "./other.js" }',
  );
  expect(await buildInProcess(root)).toEqual(['other']);
});
