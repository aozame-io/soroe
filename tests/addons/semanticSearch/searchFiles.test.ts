/** @soroe/addon-semantic-search: its files in builds and in the dev server, and what is found with them. */
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { experimental_searchFiles } from '@soroe/addon-semantic-search/preset';

import { createEncoder, DIMENSIONS } from '../../../packages/addon-semantic-search/src/encoder';
import { componentOf, findingsOf } from '../../../packages/addon-semantic-search/src/findings';
import {
  FileList,
  Findings,
  readJson,
} from '../../../packages/addon-semantic-search/src/model/values';
import { readModel } from '../../../packages/addon-semantic-search/src/modelFiles';
import { nearest } from '../../../packages/addon-semantic-search/src/nearest';
import { cachedVectors } from '../../../packages/addon-semantic-search/src/vectorCache';
import { buildStatic } from '../../../src/server/build/static';
import { resolveAddons } from '../../../src/server/config/addonResolve';
import { startDevServer } from '../../../src/server/dev/server';
import { addonSearchFiles } from '../../../src/server/manifest/searchHook';

const root = join(tmpdir(), `soroe-semantic-${process.pid}`);
const ADDON = join(import.meta.dir, '../../../packages/addon-semantic-search/src');
const options = { renderer: 'vanilla', cwd: root, quiet: true } as const;

const story = (title: string, about: string): string =>
  `/** ${about} */
export default { title: '${title}', render: () => document.createElement('p') };
export const Basic = {};
`;
beforeAll(async () => {
  await Bun.write(join(root, 'package.json'), '{}');
  await Bun.write(
    join(root, 'src/A.stories.ts'),
    story('Forms/LoginCard', 'Asks for the mail address and the password.'),
  );
  await Bun.write(
    join(root, 'src/B.stories.ts'),
    story('Data/Spark', 'A tiny chart of the last weeks.'),
  );
  await Bun.write(
    join(root, 'src/C.stories.ts'),
    story('Media/Cover', 'A large photo with rounded corners.'),
  );
});
afterAll(() => rm(root, { recursive: true, force: true }));

test('findingsOf: components, props with a description, sections of pages and stories', () => {
  const entries = [
    { id: 'a-button--big', type: 'story', title: 'A/Button', name: 'Big' },
    { id: 'a-button--big:t', type: 'story', title: 'A/Button', name: 'works', subtype: 'test' },
    { id: 'guide--docs', type: 'docs', title: 'Guide', name: 'Docs' },
  ];
  const found = findingsOf(
    [
      { kind: 'page', id: 'guide--docs', name: 'Colors', text: 'x'.repeat(200) },
      { kind: 'prop', id: 'a-button', name: 'tone', text: 'Danger or not' },
      { kind: 'prop', id: 'a-button', name: 'size', text: '' },
      { kind: 'story', id: 'a-button--big', name: 'Big', text: 'For phones' },
    ],
    entries,
  );
  expect(found.map(({ finding, meaning }) => `${finding.kind} | ${meaning}`)).toEqual([
    'component | A > Button\n',
    `page | Guide > Docs > Colors\n${'x'.repeat(200)}`,
    'prop | A > Button > tone\nDanger or not',
    'story | A > Button > Big\nFor phones',
  ]);
  // The window shows the start of a long text
  expect(found[1]?.finding.text).toBe(`${'x'.repeat(140)}…`);
});

test('vectors are kept for the next build, and those of texts that are gone are dropped', async () => {
  const dir = join(root, 'cache');
  await mkdir(dir, { recursive: true });
  const file = join(dir, 'vectors-bekko-a8m-1.bin');
  const size = (): number => Bun.file(file).size / (8 + DIMENSIONS * 4);
  const [one, two] = await cachedVectors(['sign in', 'a chart'], dir);
  expect(size()).toBe(2);
  const { mtimeMs } = await stat(file);
  expect(await cachedVectors(['a chart', 'sign in'], dir)).toEqual([two, one] as Float32Array[]);
  expect(await stat(file)).toMatchObject({ mtimeMs });
  expect(await cachedVectors(['a chart'], dir)).toEqual([two] as Float32Array[]);
  expect(size()).toBe(1);
  // A file that was cut short
  await Bun.write(file, 'broken');
  expect(await cachedVectors(['a chart'], dir)).toEqual([two] as Float32Array[]);
}, 30_000);

describe('the files of a catalog', () => {
  type Read = (name: string) => Promise<Uint8Array<ArrayBuffer>>;
  /** What the worker of the page does with the files. */
  async function finder(read: Read): Promise<(query: string) => Promise<string | undefined>> {
    const kinds = new Map<string, string>(
      Object.entries(readJson(FileList, new TextDecoder().decode(await read('index.json'))) ?? {}),
    );
    const bytes = async (kind: string): Promise<Uint8Array<ArrayBuffer>> =>
      Bun.gunzipSync(await read(kinds.get(kind) ?? kind));
    const findings = readJson(Findings, new TextDecoder().decode(await bytes('findings'))) ?? [];
    const packed = await bytes('vectors');
    const vectors = new Int8Array(packed.buffer, packed.byteOffset, packed.length);
    expect(vectors).toHaveLength(findings.length * DIMENSIONS);
    const embed = await createEncoder(await readModel());
    return async (query) => {
      const groupOf = ({ id }: { id: string }): string => componentOf(id);
      const [found] = nearest(await embed(query), vectors, findings, { count: 1, groupOf });
      return found && componentOf(found.id);
    };
  }

  test('a build with the addon finds by meaning, in another language too; one without has no such file', async () => {
    const plain = await buildStatic({ ...options, outDir: join(root, 'plain') });
    expect(plain.files.filter((f) => f.startsWith('soroe-search'))).toEqual(['soroe-search.json']);

    const outDir = join(root, 'out');
    const built = await buildStatic({ ...options, outDir, addons: [ADDON] });
    expect(built.files).toContain('soroe-search/worker.js');
    const find = await finder((name) => Bun.file(join(outDir, 'soroe-search', name)).bytes());
    expect(await find('where people sign in to their account')).toBe('forms-logincard');
    expect(await find('メールアドレスとパスワードを入力する')).toBe('forms-logincard');
    expect(await find('ここ数週間のグラフ')).toBe('data-spark');
  }, 30_000);

  test('the dev server makes them when asked, as a script the browser accepts, and again after a change', async () => {
    const dev = await startDevServer({ ...options, port: 0, addons: [ADDON] });
    try {
      const load = (name: string): Promise<Response> => fetch(`${dev.url}soroe-search/${name}`);
      const script = await load('worker.js');
      expect(script.headers.get('content-type')).toContain('javascript');
      expect(await load('no-such-file.bin')).toHaveProperty('status', 404);
      const first = await load('index.json');
      const before = await first.text();
      const rebuilt = dev.rebuild();
      await Bun.write(join(root, 'src/C.stories.ts'), story('Media/Cover', 'Something else.'));
      await rebuilt;
      const second = await load('index.json');
      expect(await second.text()).not.toBe(before);
    } finally {
      await dev.close();
    }
  }, 30_000);
});

test('a catalog without entries has files too, next to those of other addons', async () => {
  const files = await experimental_searchFiles(
    { 'other.txt': 'kept' },
    { parts: [], index: { entries: {} }, root },
  );
  expect(files['other.txt']).toBe('kept');
  const list = readJson(FileList, String(files['index.json']));
  expect(Object.values(list ?? {}).every((name) => name in files)).toBe(true);
}, 30_000);

test('experimental_searchFiles: presets get the files so far; a failing one is skipped, and no path leaves the folder', async () => {
  const write = (name: string, code: string): Promise<number> =>
    Bun.write(join(root, name, 'preset.ts'), code);
  await write(
    'one',
    `export const experimental_searchFiles = (existing, { parts, index, root, word }) => ({
       ...existing, 'a.txt': [word, parts.length, Object.keys(index.entries).length, root].join(' '),
       'b.bin': new Uint8Array([1, 2]), '../c.txt': 'no', 'd.txt': 4 });`,
  );
  await write(
    'two',
    "export const experimental_searchFiles = () => { throw new Error('broken'); };",
  );
  const error = spyOn(console, 'error').mockImplementation(() => undefined);
  const addons = await resolveAddons(
    root,
    [{ name: './one', options: { word: 'hi' } }, './two'],
    {},
  );
  let isRead = false;
  const parts = (): Promise<[]> => {
    isRead = true;
    return Promise.resolve([]);
  };
  const index = { v: 5, entries: {} } as const;
  const files = await addonSearchFiles({ addons, root }, index, parts);
  expect([...files.keys()]).toEqual(['soroe-search/a.txt', 'soroe-search/b.bin']);
  expect(await files.get('soroe-search/a.txt')?.text()).toBe(`hi 0 0 ${root}`);
  expect(String(error.mock.calls[0]?.[0])).toContain('broken');
  error.mockRestore();
  // Without such an addon, not even the texts are collected
  isRead = false;
  expect(await addonSearchFiles({ addons: [], root }, index, parts)).toEqual(new Map());
  expect(isRead).toBe(false);
});
