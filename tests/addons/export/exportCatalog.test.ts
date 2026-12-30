/** The export addon's catalog download: the list of files a build writes, and what is fetched and stored. */
import { afterAll, afterEach, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';

import { buildStatic } from '../../../src/server/build/static';
import {
  catalogFiles,
  HOW_TO_OPEN,
  howToOpen,
  safePaths,
  writeCatalog,
  zipCatalog,
} from '../../../src/ui/addons/export/catalog';
import { ADDON_NAME, fileName, FILES_FILE } from '../../../src/ui/addons/export/shared';
import { urlOf } from '../../support/dom';

const BASE = 'https://example.test/catalog/';
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** A site that has the files of `pages` below BASE, and nothing else. */
function serve(pages: Record<string, string>): string[] {
  const asked: string[] = [];
  const fn = async (input: string | URL | Request): Promise<Response> => {
    const url = urlOf(input);
    asked.push(url);
    const page = url.startsWith(BASE)
      ? pages[decodeURIComponent(url.slice(BASE.length))]
      : undefined;
    return page === undefined ? new Response('', { status: 404 }) : new Response(page);
  };
  globalThis.fetch = Object.assign(fn, { preconnect: () => undefined });
  return asked;
}

test('a file name keeps what a file system takes, and falls back when nothing is left', () => {
  expect(fileName('components-button--primary', 'story')).toBe('components-button--primary');
  expect(fileName('  Acme: UI / v2?  ', 'catalog')).toBe('Acme- UI - v2');
  expect(fileName('..', 'catalog')).toBe('catalog');
  expect(fileName('', 'story')).toBe('story');
  expect(fileName('カタログ', 'catalog')).toBe('カタログ');
  expect(fileName('x'.repeat(200), 'story')).toHaveLength(80);
});

test('a list of files is taken only for paths inside the catalog', () => {
  expect(
    safePaths(['index.html', 'assets/a.js', '../secret', '/etc/passwd', 'a//b', 'a/./b', 3, '']),
  ).toEqual(['index.html', 'assets/a.js']);
  expect(safePaths([String.raw`c:\x`, 'https://other.test/x', String.raw`a\b`])).toEqual([]);
  expect(safePaths({ 0: 'index.html' })).toEqual([]);
});

test('the list is read from the catalog; without one there is nothing to hand out', async () => {
  serve({ [FILES_FILE]: '["index.html","../x"]' });
  expect(await catalogFiles(BASE)).toEqual(['index.html']);
  serve({});
  expect(await catalogFiles(BASE)).toEqual([]);
  serve({ [FILES_FILE]: '<!doctype html>' });
  expect(await catalogFiles(BASE)).toEqual([]);
});

test('the note in the archive says why a double click shows nothing, and what to run', () => {
  const text = howToOpen('Acme UI');
  expect(text).toStartWith('Acme UI: a catalog built with Soroe.');
  expect(text).toContain('file://');
  expect(text).toContain('bunx @soroe/soroe preview -o .');
});

/** The names in an archive and the text of each file (the format is checked in tests/oracles/catalog/zip.test.ts). */
async function unzip(blob: Blob): Promise<Record<string, string>> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const out: Record<string, string> = {};
  let at = 0;
  // oxlint-disable-next-line no-restricted-syntax -- 次のファイルの位置は、前のファイルの長さを読むまで分からない
  while (view.getUint32(at, true) === 0x04_03_4b_50) {
    const packed = view.getUint32(at + 18, true);
    const nameLength = view.getUint16(at + 26, true);
    const from = at + 30 + nameLength;
    const stored = bytes.subarray(from, from + packed);
    const data = view.getUint16(at + 8, true) === 8 ? inflateRawSync(stored) : stored;
    out[new TextDecoder().decode(bytes.subarray(at + 30, from))] = new TextDecoder().decode(data);
    at = from + packed;
  }
  return out;
}

const quiet = { onProgress: () => undefined };

test('the archive holds every file of the list under its path, and the note', async () => {
  const pages = {
    'index.html': '<p>hi</p>',
    'assets/a #1.js': 'a'.repeat(500),
    'img/深/x.svg': '',
  };
  const asked = serve(pages);
  const steps: [number, number][] = [];
  const blob = await zipCatalog(BASE, 'Acme', Object.keys(pages), {
    onProgress: (done, of) => {
      steps.push([done, of]);
    },
  });
  expect(blob.type).toBe('application/zip');
  expect(await unzip(blob)).toEqual({ [HOW_TO_OPEN]: howToOpen('Acme'), ...pages });
  // A `#` in a name is a part of the name, not the start of a fragment
  expect(asked).toContain(`${BASE}assets/a%20%231.js`);
  expect(steps.toSorted(([a], [b]) => a - b)).toEqual([
    [1, 3],
    [2, 3],
    [3, 3],
  ]);
});

test('a file that is gone stops the download with its name', async () => {
  serve({ 'index.html': 'x' });
  await expect(zipCatalog(BASE, 'Acme', ['index.html', 'gone.js'], quiet)).rejects.toThrow(
    'gone.js: 404',
  );
});

test('after a file that is gone, no other file is asked for', async () => {
  const names = Array.from({ length: 40 }, (_, i) => `${String(i)}.js`);
  const asked = serve(Object.fromEntries(names.slice(1).map((name) => [name, name])));
  await expect(zipCatalog(BASE, 'Acme', names, quiet)).rejects.toThrow('0.js: 404');
  const before = asked.length;
  await Bun.sleep(20);
  expect(asked.length).toBe(before);
  expect(before).toBeLessThan(names.length);
});

test('stopping it ends the download with an AbortError, and no archive', async () => {
  serve({ 'a.js': 'a', 'b.js': 'b' });
  const stop = new AbortController();
  const seen: number[] = [];
  const reading = {
    signal: stop.signal,
    onProgress: (done: number) => {
      seen.push(done);
      stop.abort();
    },
  };
  await expect(zipCatalog(BASE, 'Acme', ['a.js', 'b.js'], reading)).rejects.toMatchObject({
    name: 'AbortError',
  });
  expect(seen).toEqual([1]);
});

/** A folder as the File System Access API hands it out, kept in `files`. */
function folder(files: Record<string, string>, path = ''): FileSystemDirectoryHandle {
  const handle = {
    getDirectoryHandle: async (name: string) => folder(files, `${path}${name}/`),
    getFileHandle: async (name: string) => ({
      createWritable: async () => ({
        write: async (data: Uint8Array) => {
          files[path + name] = new TextDecoder().decode(data);
        },
        close: async () => undefined,
      }),
    }),
  };
  return handle as unknown as FileSystemDirectoryHandle;
}

test('into a folder, each file is written below the folders of its path', async () => {
  const pages = { 'index.html': '<p>hi</p>', 'assets/deep/a.js': 'let a' };
  serve(pages);
  const files: Record<string, string> = {};
  await writeCatalog(folder(files), BASE, 'Acme', Object.keys(pages), quiet);
  expect(files).toEqual({ [HOW_TO_OPEN]: howToOpen('Acme'), ...pages });
});

const outDir = join(tmpdir(), `soroe-export-${process.pid}`);
afterAll(() => rm(outDir, { recursive: true, force: true }));

test('a build with the addon lists all its files, those of staticDirs too; one without writes no list', async () => {
  const root = join(outDir, 'project');
  await Bun.write(
    join(root, 'src/A.stories.ts'),
    `export default { title: 'A' };\nexport const One = { render: () => 'one' };`,
  );
  await Bun.write(join(root, 'public/deep/logo.txt'), 'logo');
  const options = { cwd: root, renderer: 'vanilla' as const, staticDirs: ['public'], quiet: true };
  const out = join(root, 'out');
  const built = await buildStatic({ ...options, outDir: out, addons: [ADDON_NAME] });
  const listed: unknown = await Bun.file(join(out, FILES_FILE)).json();
  const onDisk = await Array.fromAsync(new Bun.Glob('**/*').scan({ cwd: out, dot: true }));
  expect(listed).toEqual(onDisk.map((path) => path.replaceAll('\\', '/')).toSorted());
  expect(listed).toEqual(expect.arrayContaining([...built.files, 'deep/logo.txt', FILES_FILE]));

  const plain = join(root, 'plain');
  await buildStatic({ ...options, outDir: plain });
  expect(await Bun.file(join(plain, FILES_FILE)).exists()).toBe(false);
});
