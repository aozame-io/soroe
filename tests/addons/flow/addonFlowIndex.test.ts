/** @soroe/addon-flow in the index: its preset adds the files, and each becomes a docs page. */
import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { stories } from '../../../packages/addon-flow/src/preset';
import { buildIndex } from '../../../src/compile/indexer/indexer';
import { loadConfig } from '../../../src/server/config/config';

const roots: string[] = [];
afterAll(async () => {
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })));
});

const PRESET = join(import.meta.dir, '../../../packages/addon-flow/src/preset.ts');

async function indexOf(files: Record<string, string>, options = {}) {
  const root = await mkdtemp(join(tmpdir(), 'soroe-flow-'));
  roots.push(root);
  const addon = JSON.stringify({ name: PRESET, options });
  const all = {
    'package.json': '{}',
    'soroe.config.ts': `export default { renderer: 'vanilla', addons: [${addon}] };`,
    ...files,
  };
  await Promise.all(Object.entries(all).map(([path, text]) => Bun.write(join(root, path), text)));
  return buildIndex(await loadConfig(root));
}

const FLOW = JSON.stringify({ epic: 'SHOP', nodes: [{ id: 'a', data: { label: 'A' } }] });

test('a flow file is a docs page; its story stays out of the sidebar and the tests', async () => {
  const { index, errors, files } = await indexOf({
    'src/a.flow.json': FLOW,
    'src/B.stories.ts': "export default { title: 'B' };\nexport const One = {};\n",
  });
  expect(errors).toEqual([]);
  expect(Object.keys(index.entries).toSorted()).toEqual([
    'b--one',
    'shop-ux-flow--docs',
    'shop-ux-flow--flow',
  ]);
  expect(index.entries['shop-ux-flow--docs']?.tags).toContain('dev');
  expect(index.entries['shop-ux-flow--flow']?.tags).toEqual(['autodocs']);
  const module = files.find((f) => f.includes('.cache/soroe-flow')) ?? '';
  expect(await Bun.file(module).text()).toContain('a.flow.json');
});

test('flowGlob, and a file that is wrong is reported by its name', async () => {
  const { index, errors } = await indexOf(
    { 'src/a.flow.json': FLOW, 'flows/b.flow.json': '{"nodes": []}' },
    { flowGlob: 'flows/*.flow.json' },
  );
  expect(index.entries).toEqual({});
  expect(errors).toEqual(['flows/b.flow.json: The file needs "epic", a text']);
  expect(() => stories([], { flowGlob: '' })).toThrow('The option "flowGlob"');
});
