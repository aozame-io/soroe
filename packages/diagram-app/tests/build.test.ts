/** The files that go on the site, the service worker that keeps them, and the start of the page. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { newDiagram, readDiagram } from '@soroe/diagram/preact';

import { flush, setupDom } from '../../../tests/dom';
import { buildApp } from '../build';
import { manifest } from '../manifest';
import { formOf, savedName } from '../src/format';
import { createShelf } from '../src/shelf';
import { languageOf, wordsIn } from '../src/words';
import { drawing } from './fakes';

let out: string;
let files: string[];
beforeAll(async () => {
  out = await mkdtemp(join(tmpdir(), 'soroe-diagram-app-'));
  await buildApp(out);
  files = await readdir(out);
});
afterAll(() => rm(out, { recursive: true, force: true }));

test('everything the page and the manifest name is there, by a relative path', async () => {
  const page = await Bun.file(join(out, 'index.html')).text();
  const named = [
    ...Array.from(page.matchAll(/(?:src|href)="([^"]+)"/gu), ([, path]) => path ?? ''),
    ...manifest.icons.map(({ src }) => src),
  ];
  expect(named).toHaveLength(7);
  for (const path of named) {
    expect(path).toStartWith('./');
    expect(files).toContain(path.slice(2));
  }
  expect(await Bun.file(join(out, 'manifest.webmanifest')).json()).toEqual(manifest);
});

test('what draws formulas is in a file of its own, and its license is there', async () => {
  const main = files.find((file) => /^main-.*\.js$/u.test(file)) ?? '';
  expect(Bun.file(join(out, main)).size).toBeLessThan(1_000_000);
  const parts = files.filter((file) => file.startsWith('part-'));
  expect(parts.some((file) => Bun.file(join(out, file)).size > 1_000_000)).toBe(true);
  expect(await Bun.file(join(out, 'licenses.txt')).text()).toContain('Apache License');
});

test('the service worker keeps every file but itself', async () => {
  const worker = await Bun.file(join(out, 'sw.js')).text();
  for (const file of files.filter((name) => name !== 'sw.js' && name !== 'index.html'))
    expect(worker).toContain(`"./${file}"`);
  expect(worker).toContain('"./"');
  expect(worker).not.toContain('./sw.js');
});

test('the same source gives the same build, so that nothing is fetched anew for nothing', async () => {
  const before = await Bun.file(join(out, 'sw.js')).text();
  await buildApp(out);
  expect(await Bun.file(join(out, 'sw.js')).text()).toBe(before);
});

/** The caches of a browser, in memory. */
function fakeCaches(): { store: CacheStorage; kept: Map<string, string[]> } {
  const kept = new Map<string, string[]>();
  const open = async (name: string) => {
    const shelf = kept.get(name) ?? [];
    kept.set(name, shelf);
    return {
      async addAll(requests: Request[]) {
        shelf.push(...requests.map(({ url }) => url));
      },
      match: async ({ url }: Request) =>
        shelf.includes(url.split('?')[0] ?? '') ? new Response('kept') : undefined,
    };
  };
  const store = {
    open,
    keys: async () => [...kept.keys()],
    delete: async (name: string) => kept.delete(name),
  };
  return { store: store as unknown as CacheStorage, kept };
}

describe('the shelf', () => {
  test('answers with its own files, and leaves the caches of the rest of the site alone', async () => {
    const { store, kept } = fakeCaches();
    kept.set('soroe-diagram-old', []);
    kept.set('other', []);
    const shelf = createShelf('new', ['http://localhost/app/'], store);
    await shelf.fill();
    await shelf.tidy();
    expect([...kept.keys()].toSorted()).toEqual(['other', 'soroe-diagram-new']);
    const answer = await shelf.answer(new Request('http://localhost/app/?from=home'));
    expect(await answer.text()).toBe('kept');
  });

  test('asks the network for anything else', async () => {
    const server = Bun.serve({ port: 0, fetch: () => new Response('network') });
    const shelf = createShelf('new', [], fakeCaches().store);
    const answer = await shelf.answer(new Request(server.url));
    expect(await answer.text()).toBe('network');
    await server.stop(true);
  });

  test('is what the service worker uses', async () => {
    const { store, kept } = fakeCaches();
    const { caches, addEventListener } = globalThis;
    const heard = new Map<string, (event: unknown) => void>();
    let skipped = false;
    Object.assign(globalThis, {
      BUILD: 'b',
      FILES: ['http://localhost/app/'],
      caches: store,
      addEventListener: (name: string, listener: (event: unknown) => void) =>
        heard.set(name, listener),
      async skipWaiting() {
        skipped = true;
      },
    });
    await import('../src/sw');
    Object.assign(globalThis, { caches, addEventListener });
    const work: Promise<unknown>[] = [];
    const waitUntil = (promise: Promise<unknown>): void => void work.push(promise);
    heard.get('install')?.({ waitUntil });
    await Promise.all(work);
    heard.get('activate')?.({ waitUntil });
    await Promise.all(work);
    expect(skipped).toBe(true);
    expect([...kept.keys()]).toEqual(['soroe-diagram-b']);
    const answers: Promise<Response>[] = [];
    const respondWith = (answer: Promise<Response>): void => void answers.push(answer);
    heard.get('fetch')?.({ request: new Request('http://localhost/app/'), respondWith });
    const post = new Request('http://localhost/app/', { method: 'POST' });
    heard.get('fetch')?.({ request: post, respondWith });
    expect(answers).toHaveLength(1);
    const [answer] = await Promise.all(answers);
    expect(await answer?.text()).toBe('kept');
  });
});

test('the name of a file says its form, and a picture gets a file beside it', async () => {
  expect(['a.soroe', 'a.drawio', 'A.XML', 'a.drawio.svg', 'a.png', 'a'].map(formOf)).toEqual([
    'json',
    'drawio',
    'drawio',
    undefined,
    undefined,
    undefined,
  ]);
  const own = newDiagram('One');
  const theirs = await readDiagram(drawing('One'));
  expect(['a.soroe', 'a.drawio', '図'].map((name) => savedName(name, own))).toEqual([
    'a.soroe',
    'a.drawio',
    '図.soroe',
  ]);
  expect(['a.drawio.svg', 'v1.2.svg'].map((name) => savedName(name, theirs))).toEqual([
    'a.drawio',
    'v1.2.drawio',
  ]);
});

test('the first language of the reader that we have', () => {
  expect(languageOf(['fr', 'ja-JP', 'en'])).toBe('ja');
  expect(languageOf(['zh-CN'])).toBe('zh-Hans');
  expect(languageOf(['fr'])).toBe('en');
  expect(wordsIn('ja').save).toBe('保存');
});

describe('the page', () => {
  setupDom('<div id="app"></div>');
  test('starts the app', async () => {
    await import('../src/main');
    await flush();
    expect(document.querySelector('#app h1')).not.toBeNull();
    expect(document.documentElement.lang).toBe('en');
  });
});
