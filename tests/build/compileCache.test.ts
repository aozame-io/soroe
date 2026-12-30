import { afterAll, afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readdir, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { BunPlugin } from 'bun';

import {
  cached,
  compileCache,
  compileCacheDir,
  pruneCompileCache,
  resetCompileCache,
  type Compiled,
} from '../../src/compile/bundler/compileCache';
import { compileMdx } from '../../src/compile/indexer/mdx';
import sveltePlugin from '../../src/compile/plugins/svelte';
import vuePlugin from '../../src/compile/plugins/vue';
import { loadConfig } from '../../src/server/config/config';

const repo = join(import.meta.dir, '../..');
const dirs: string[] = [];
afterAll(() => Promise.all(dirs.map((d) => rm(d, { recursive: true, force: true }))));
// the other test files run without the cache (tests/support/noCompileCache.ts); this one turns it on
beforeEach(() => {
  delete process.env['SOROE_COMPILE_CACHE'];
  resetCompileCache();
});
afterEach(() => {
  process.env['SOROE_COMPILE_CACHE'] = 'off';
  resetCompileCache();
});

/** A project folder outside the repository, with a lockfile and the repository's packages. */
async function project(lockfile = true): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-compile-cache-'));
  dirs.push(dir);
  if (lockfile) await Bun.write(join(dir, 'bun.lock'), '{ "lockfileVersion": 1 }\n');
  return dir;
}

async function entries(root: string): Promise<string[]> {
  try {
    return await readdir(compileCacheDir(root));
  } catch {
    return [];
  }
}

/** `cached` with a compile that counts its runs. */
function counter() {
  const value: Compiled = { contents: 'export default 1;', loader: 'js' };
  const state = { runs: 0, reads: [] as string[] };
  const compile = async (read: (path: string) => void): Promise<Compiled> => {
    state.runs += 1;
    state.reads.forEach((r) => {
      read(r);
    });
    return value;
  };
  return { state, compile };
}

test('without a lockfile nothing is cached', async () => {
  const root = await project(false);
  const { state, compile } = counter();
  await cached(root, ['k'], compile);
  await cached(root, ['k'], compile);
  expect(state.runs).toBe(2);
  expect(await entries(root)).toEqual([]);
  expect(await compileCache(root)).toBeUndefined();
});

test('SOROE_COMPILE_CACHE=off turns it off', async () => {
  const root = await project();
  process.env['SOROE_COMPILE_CACHE'] = 'off';
  const { state, compile } = counter();
  await cached(root, ['k'], compile);
  await cached(root, ['k'], compile);
  expect(state.runs).toBe(2);
  expect(await entries(root)).toEqual([]);
});

test('the same key parts are compiled once; other parts or another lockfile compile again', async () => {
  const root = await project();
  const { state, compile } = counter();
  expect(await cached(root, ['vue', 'a.vue', 'one'], compile)).toEqual({
    contents: 'export default 1;',
    loader: 'js',
  });
  await cached(root, ['vue', 'a.vue', 'one'], compile);
  expect(state.runs).toBe(1);
  await cached(root, ['vue', 'a.vue', 'two'], compile);
  expect(state.runs).toBe(2);
  // a new process after `bun add`: the lockfile changed
  resetCompileCache();
  await Bun.write(join(root, 'bun.lock'), '{ "lockfileVersion": 1, "x": 2 }\n');
  await cached(root, ['vue', 'a.vue', 'one'], compile);
  expect(state.runs).toBe(3);
});

test('a lockfile in a folder above (a workspace root) counts', async () => {
  const root = await project();
  const pkg = join(root, 'packages/ui');
  await mkdir(pkg, { recursive: true });
  const { state, compile } = counter();
  await cached(pkg, ['x'], compile);
  await cached(pkg, ['x'], compile);
  expect(state.runs).toBe(1);
});

test('an entry is used only while the project files its compile read are unchanged', async () => {
  const root = await project();
  const types = join(root, 'types.ts');
  const missing = join(root, 'later.ts');
  await Bun.write(types, 'export type A = 1;\n');
  const { state, compile } = counter();
  state.reads = [types, missing, join(root, 'node_modules/x/index.d.ts')];
  await cached(root, ['k'], compile);
  await cached(root, ['k'], compile);
  expect(state.runs).toBe(1);
  await Bun.write(types, 'export type A = 2;\n');
  await cached(root, ['k'], compile);
  expect(state.runs).toBe(2);
  // a file that did not exist then
  await Bun.write(missing, 'export {};\n');
  await cached(root, ['k'], compile);
  expect(state.runs).toBe(3);
  await cached(root, ['k'], compile);
  expect(state.runs).toBe(3);
});

test('broken entries are compiled again', async () => {
  const root = await project();
  const { state, compile } = counter();
  await cached(root, ['k'], compile);
  const [name = ''] = await entries(root);
  const file = join(compileCacheDir(root), name);
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ壊して確かめる
  for (const bad of [
    'not json',
    '{"value": 1}',
    '{"value": {"contents": "x", "loader": "wasm"}}',
    '{"value": {"contents": "x", "loader": "js"}, "deps": "x"}',
    '{"value": {"contents": "x", "loader": "js"}, "deps": [[1, 2]]}',
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.write(file, bad);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await cached(root, ['k'], compile);
  }
  expect(state.runs).toBe(6);
});

test('a cache folder that cannot be written is skipped', async () => {
  const root = await project();
  // a file where the folder should be
  await Bun.write(join(root, 'node_modules/.cache/soroe/compile'), 'x');
  const { state, compile } = counter();
  await cached(root, ['k'], compile);
  await cached(root, ['k'], compile);
  expect(state.runs).toBe(2);
});

test('pruning keeps only the entries this process used', async () => {
  const root = await project();
  const { compile } = counter();
  await cached(root, ['old'], compile);
  resetCompileCache();
  await cached(root, ['new'], compile);
  expect(await entries(root)).toHaveLength(2);
  await pruneCompileCache(root);
  expect(await entries(root)).toHaveLength(1);
  // a project whose cache was never opened is left alone
  const other = await project();
  await pruneCompileCache(other);
  expect(await entries(other)).toEqual([]);
});

/** Bundles `entry` of a project with `plugin`, as `soroe build` does. */
async function bundle(root: string, entry: string, plugin: BunPlugin): Promise<string> {
  const result = await Bun.build({
    entrypoints: [join(root, entry)],
    plugins: [plugin],
    root,
    target: 'browser',
    external: ['vue', 'svelte', 'svelte/*'],
  });
  expect(result.success).toBe(true);
  const texts = await Promise.all(result.outputs.map((o) => o.text()));
  return texts.join('\n');
}

/** Links the packages the compilers need (not all of node_modules: the cache lives in there). */
async function withPackages(root: string): Promise<void> {
  await mkdir(join(root, 'node_modules'), { recursive: true });
  await Promise.all(
    ['vue', '@vue', 'svelte', '@soroe', 'satteri'].map((name) =>
      symlink(join(repo, 'node_modules', name), join(root, 'node_modules', name)),
    ),
  );
}

test('vue: a component compiled once is read back, and again after its props type changes', async () => {
  const root = await project();
  await withPackages(root);
  await Bun.write(join(root, 'props.ts'), 'export interface Props { label: string }\n');
  await Bun.write(
    join(root, 'Badge.vue'),
    '<script setup lang="ts">\nimport type { Props } from \'./props\';\ndefineProps<Props>();\n</script>\n<template><b class="x">{{ label }}</b></template>\n<style scoped>.x { color: red; }</style>\n',
  );
  await Bun.write(join(root, 'main.ts'), "export { default } from './Badge.vue';\n");
  const first = await bundle(root, 'main.ts', vuePlugin);
  expect(first).toContain('label');
  const files = await entries(root);
  expect(files).toHaveLength(2); // the component and its style
  resetCompileCache();
  expect(await bundle(root, 'main.ts', vuePlugin)).toBe(first);
  expect(await entries(root)).toEqual(files);
  // the imported type changed: compiled again
  resetCompileCache();
  await Bun.write(
    join(root, 'props.ts'),
    'export interface Props { label: string; count?: number }\n',
  );
  expect(await bundle(root, 'main.ts', vuePlugin)).toContain('count');
});

test('svelte: the docgen follows an imported props type; packages go without', async () => {
  const root = await project();
  await withPackages(root);
  await Bun.write(join(root, 'props.ts'), 'export interface Props { label: string }\n');
  const component =
    '<script lang="ts">import type { Props } from \'./props\'; let { label }: Props = $props();</script>\n{label}\n';
  await Bun.write(join(root, 'Badge.svelte'), component);
  await Bun.write(join(root, 'main.ts'), "export { default } from './Badge.svelte';\n");
  expect(await bundle(root, 'main.ts', sveltePlugin)).toContain('__docgenInfo');
  resetCompileCache();
  await Bun.write(
    join(root, 'props.ts'),
    'export interface Props { label: string; tone?: 1 | 2 }\n',
  );
  expect(await bundle(root, 'main.ts', sveltePlugin)).toContain('tone');
  const dir = join(root, 'node_modules/pkg');
  await Bun.write(join(dir, 'package.json'), '{ "name": "pkg", "svelte": "./Badge.svelte" }');
  await Bun.write(join(dir, 'props.ts'), 'export interface Props { label: string }\n');
  await Bun.write(join(dir, 'Badge.svelte'), component);
  await Bun.write(join(root, 'lib.ts'), "export { default } from 'pkg/Badge.svelte';\n");
  expect(await bundle(root, 'lib.ts', sveltePlugin)).not.toContain('__docgenInfo');
});

test('svelte: components and rune modules are read back', async () => {
  const root = await project();
  await withPackages(root);
  await Bun.write(
    join(root, 'Count.svelte'),
    '<script>let { n = 1 } = $props();</script>\n<b>{n}</b>\n',
  );
  await Bun.write(join(root, 'store.svelte.ts'), 'export const s = $state({ n: 1 as number });\n');
  await Bun.write(
    join(root, 'main.ts'),
    "export { default } from './Count.svelte';\nexport { s } from './store.svelte.ts';\n",
  );
  const first = await bundle(root, 'main.ts', sveltePlugin);
  expect(await entries(root)).toHaveLength(2);
  resetCompileCache();
  expect(await bundle(root, 'main.ts', sveltePlugin)).toBe(first);
});

test('mdx: a page is compiled again when the config changes', async () => {
  const root = await project();
  await withPackages(root);
  await Bun.write(join(root, 'Intro.mdx'), '# Hello\n');
  const configFile = join(root, 'soroe.config.ts');
  await Bun.write(configFile, "export default { addons: ['@soroe/addon-mdx'] };\n");
  const config = { ...(await loadConfig(root)), configFile };
  const out = await compileMdx(join(root, 'Intro.mdx'), config);
  expect(await Bun.file(out).text()).toContain('Hello');
  expect(await entries(root)).toHaveLength(1);
  await Bun.write(configFile, "export default { addons: ['@soroe/addon-mdx'], title: 'x' };\n");
  resetCompileCache();
  await Bun.write(join(root, 'Intro.mdx'), '# Hello again\n');
  await compileMdx(join(root, 'Intro.mdx'), config);
  expect(await entries(root)).toHaveLength(2);
});
