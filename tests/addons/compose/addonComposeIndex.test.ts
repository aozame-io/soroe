/** @soroe/addon-compose on the server: each screen file is a story, and the dev server saves them. */
import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  experimental_serverChannel,
  save,
  stories,
} from '../../../packages/addon-compose/src/preset';
import { buildIndex } from '../../../src/compile/indexer/indexer';
import type { ServerChannel } from '../../../src/coreServer';
import { loadConfig } from '../../../src/server/config/config';
import { flush } from '../../support/dom';

const roots: string[] = [];
afterAll(async () => {
  await Promise.all(roots.map((root) => rm(root, { recursive: true, force: true })));
});

const PRESET = join(import.meta.dir, '../../../packages/addon-compose/src/preset.ts');

async function project(files: Record<string, string>, options = {}) {
  const root = await mkdtemp(join(tmpdir(), 'soroe-compose-'));
  roots.push(root);
  const addon = JSON.stringify({ name: PRESET, options });
  const all = {
    'package.json': '{}',
    'soroe.config.ts': `export default { renderer: 'react', addons: [${addon}] };`,
    ...files,
  };
  await Promise.all(Object.entries(all).map(([path, text]) => Bun.write(join(root, path), text)));
  return { root, ...(await buildIndex(await loadConfig(root))) };
}

const SCREEN = JSON.stringify({ title: 'Pages/Home', root: { story: 'b--one' } });
const STORIES = "export default { title: 'B' };\nexport const One = {};\n";
const keyOf = (module: string): string =>
  /"(?<key>[\w-]+)"\) \};/u.exec(module)?.groups?.['key'] ?? '';

test('a screen file is a story of its own, tested like the others but no component', async () => {
  const { index, errors, files } = await project({
    'src/pages/home.screen.json': SCREEN,
    'src/pages/weekly report.screen.json': '{}',
    'src/B.stories.ts': STORIES,
  });
  expect(errors).toEqual([]);
  expect(Object.keys(index.entries).toSorted()).toEqual([
    'b--one',
    'pages-home--screen',
    'pages-weekly-report--screen',
  ]);
  const entry = index.entries['pages-home--screen'];
  expect(entry).toMatchObject({ type: 'story', title: 'Pages/Home', name: 'Screen' });
  expect(entry?.tags).toEqual(['dev', 'test', 'screen']);
  const module = await Bun.file(
    files.find((f) => f.includes('.cache/soroe-compose/home-')) ?? '',
  ).text();
  // The story imports the file, so saving it redraws the page
  expect(module).toContain('home.screen.json";');
  expect(module).toContain('export const Screen = {};');
});

test('screenGlob, and a file that is wrong is reported by its name', async () => {
  const { index, errors } = await project(
    { 'src/a.screen.json': SCREEN, 'screens/b.screen.json': '{"root": {"layout": "stack"}}' },
    { screenGlob: 'screens/*.screen.json' },
  );
  expect(index.entries).toEqual({});
  expect(errors).toEqual([
    'screens/b.screen.json: root: a part needs "story" (an id) or "layout" (column, row, grid, heading, text)',
  ]);
});

test('an option that is no pattern is told, as it would find no file', () => {
  expect(stories(['a.stories.ts'], {})).toEqual(['a.stories.ts', 'src/**/*.screen.json']);
  expect(() => stories([], { screenGlob: '' })).toThrow('The option "screenGlob"');
});

test('saving writes the file of the catalog that the key stands for, checked and printed anew', async () => {
  const { root, files } = await project({ 'src/home.screen.json': SCREEN });
  const key = keyOf(await Bun.file(files.find((f) => f.includes('soroe-compose')) ?? '').text());
  const screen = '{"title":"Pages/Home","root":{"layout":"row","props":{},"children":[]}}';
  expect(await save({ key, screen })).toEqual({ key });
  expect(await Bun.file(join(root, 'src/home.screen.json')).text()).toBe(
    '{\n  "title": "Pages/Home",\n  "root": {\n    "layout": "row"\n  }\n}\n',
  );
  await expect(save({ key, screen: '{"root": 1}' })).rejects.toThrow(
    'root: a part must be an object',
  );
  expect(await save({ key: '../../etc', screen })).toEqual({
    key: '../../etc',
    error: 'The file of this screen is not in the catalog.',
  });
});

test('saving as a new screen makes a file next to the first, and never replaces one', async () => {
  const { root, files } = await project({ 'src/pages/home.screen.json': SCREEN });
  const key = keyOf(await Bun.file(files.find((f) => f.includes('soroe-compose')) ?? '').text());
  expect(await save({ key, screen: SCREEN, as: 'Pages/Weekly Report 2' })).toEqual({
    key,
    as: 'Pages/Weekly Report 2',
  });
  expect(await Bun.file(join(root, 'src/pages/weekly-report-2.screen.json')).json()).toEqual({
    title: 'Pages/Weekly Report 2',
    root: { story: 'b--one' },
  });
  expect(await save({ key, screen: SCREEN, as: 'Home' })).toEqual({
    key,
    error: 'There is a file home.screen.json already.',
  });
  expect(await save({ key, screen: SCREEN, as: '../ / ' })).toEqual({
    key,
    error: 'The name needs a letter or a number.',
  });
  expect(await Bun.file(join(root, 'src/pages/home.screen.json')).text()).toBe(SCREEN);
});

test('the dev server answers the panel, and tells why a save failed', async () => {
  const { files } = await project({ 'src/home.screen.json': SCREEN });
  const key = keyOf(await Bun.file(files.find((f) => f.includes('soroe-compose')) ?? '').text());
  const listeners: Record<string, (payload?: unknown) => void> = {};
  const sent: unknown[][] = [];
  const channel = {
    on: (event: string, fn: (payload?: unknown) => void) => {
      listeners[event] = fn;
    },
    emit: (...args: unknown[]) => {
      sent.push(args);
    },
  } as unknown as ServerChannel;
  expect(experimental_serverChannel(channel)).toBe(channel);
  listeners['soroe/compose/hello']?.();
  listeners['soroe/compose/save']?.({ key, screen: SCREEN });
  listeners['soroe/compose/save']?.({ key, screen: '{' });
  listeners['soroe/compose/save']?.({ key, screen: 1 });
  listeners['soroe/compose/save']?.({ key, screen: SCREEN, as: 'a'.repeat(501) });
  listeners['soroe/compose/save']?.('save');
  await flush(50);
  // The ones that fail answer first: they write nothing. Without a key there is no one to answer
  expect(sent).toEqual([
    ['soroe/compose/ready'],
    ['soroe/compose/saved', { key, error: expect.stringContaining('string') as unknown }],
    ['soroe/compose/saved', { key, error: '"title" has 501 characters, and may have 500' }],
    ['soroe/compose/saved', { key, error: expect.stringContaining('JSON') as unknown }],
    ['soroe/compose/saved', { key }],
  ]);
});
