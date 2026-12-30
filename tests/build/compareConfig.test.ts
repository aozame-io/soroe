/** `compare` in the config and `--compare`: the catalog from before a change. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cli } from '../../src/cli';
import { loadConfig } from '../../src/server/config/config';
import { parseCompareFlag, toCompareRef, toCompareRefs } from '../../src/shared/options/refs';

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-compare-'));
  await Bun.write(
    join(dir, 'soroe.config.ts'),
    `export default { renderer: 'vanilla', compare: { url: 'https://a.example/main/', title: 'main' } };`,
  );
  await Bun.write(
    join(dir, 'src/A.stories.ts'),
    `export default { title: 'A' }; export const One = { render: () => 'one' };`,
  );
});
afterAll(() => rm(dir, { recursive: true, force: true }));

test('takes a url, or a url and a title', () => {
  expect(toCompareRef('../before/')).toMatchObject({ url: '../before', title: '' });
  expect(toCompareRef({ url: 'https://a.example', title: 'main' })).toMatchObject({
    url: 'https://a.example',
    title: 'main',
  });
  [undefined, '', 3, {}, { title: 'x' }].forEach((nothing) => {
    expect(toCompareRef(nothing)).toBeUndefined();
  });
});

test('comes from the config, and not into a catalog built for tests', async () => {
  const config = await loadConfig(dir);
  expect(config.compare).toMatchObject([{ url: 'https://a.example/main', title: 'main' }]);
  const forTests = await loadConfig(dir, { test: true });
  expect(forTests.compare).toEqual([]);
});

test('--compare wins and reaches the page', async () => {
  await cli(['build', '--cwd', dir, '-o', 'out', '--compare', './before', '--quiet']);
  const page = await Bun.file(join(dir, 'out/index.html')).text();
  expect(page).toContain('"compare":[{"id":"compare","title":"","url":"./before"');
});

test('a list keeps its order and gives each catalog its own id', () => {
  const refs = toCompareRefs([
    { url: 'https://a.example/main', title: 'main' },
    'https://a.example/old',
    { url: 'https://a.example/v1', title: 'v1.0' },
    { title: 'no address' },
    { url: 'https://a.example/v1-again', title: 'v1 0' },
    { url: 'https://a.example/older' },
  ]);
  expect(refs.map((r) => [r.id, r.title, r.url])).toEqual([
    ['main', 'main', 'https://a.example/main'],
    ['compare', '', 'https://a.example/old'],
    ['v1-0', 'v1.0', 'https://a.example/v1'],
    ['v1-0-2', 'v1 0', 'https://a.example/v1-again'],
    ['compare-2', '', 'https://a.example/older'],
  ]);
  // The page's own copy reads back the same
  expect(toCompareRefs(structuredClone(refs))).toEqual(refs);
  expect(toCompareRefs(undefined)).toEqual([]);
  expect(toCompareRefs('./before')).toMatchObject([{ id: 'compare', url: './before' }]);
});

test('--compare takes a title before the address', () => {
  expect(parseCompareFlag('./before')).toEqual({ url: './before' });
  expect(parseCompareFlag('v1.0=./v1')).toEqual({ url: './v1', title: 'v1.0' });
  expect(parseCompareFlag('main=https://a.example/?x=1')).toEqual({
    url: 'https://a.example/?x=1',
    title: 'main',
  });
  // An address with a query is not a title and an address
  expect(parseCompareFlag('https://a.example/?x=1')).toEqual({ url: 'https://a.example/?x=1' });
  expect(parseCompareFlag('./before?x=1')).toEqual({ url: './before?x=1' });
  expect(parseCompareFlag('=./before')).toEqual({ url: '=./before' });
});

test('several --compare reach the page in the order given', async () => {
  const flags = ['--compare', 'main=./main', '--compare', 'v1.0=./v1'];
  await cli(['build', '--cwd', dir, '-o', 'out2', '--quiet', ...flags]);
  const page = await Bun.file(join(dir, 'out2/index.html')).text();
  expect(page).toContain('"compare":[{"id":"main","title":"main","url":"./main"');
  expect(page).toContain('{"id":"v1-0","title":"v1.0","url":"./v1"');
});
