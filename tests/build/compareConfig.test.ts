/** `compare` in the config and `--compare`: the catalog from before a change. */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cli } from '../../src/cli';
import { loadConfig } from '../../src/config/config';
import { toCompareRef } from '../../src/options/refs';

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
  for (const nothing of [undefined, '', 3, {}, { title: 'x' }])
    expect(toCompareRef(nothing)).toBeUndefined();
});

test('comes from the config, and not into a catalog built for tests', async () => {
  const config = await loadConfig(dir);
  expect(config.compare).toMatchObject({ url: 'https://a.example/main', title: 'main' });
  const forTests = await loadConfig(dir, { test: true });
  expect(forTests.compare).toBeUndefined();
});

test('--compare wins and reaches the page', async () => {
  await cli(['build', '--cwd', dir, '-o', 'out', '--compare', './before', '--quiet']);
  const page = await Bun.file(join(dir, 'out/index.html')).text();
  expect(page).toContain('"compare":{"id":"compare","title":"","url":"./before"');
});
