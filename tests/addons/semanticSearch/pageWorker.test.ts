/** The thread of the page that answers: what it downloads, what it keeps, and what it says when it cannot. */
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { DIMENSIONS } from '../../../packages/addon-semantic-search/src/encoder';
import { openFiles } from '../../../packages/addon-semantic-search/src/fileStore';
import { Findings } from '../../../packages/addon-semantic-search/src/model/values';
import { makeSearchFiles } from '../../../packages/addon-semantic-search/src/searchFiles';

const root = join(tmpdir(), `soroe-semantic-page-${process.pid}`);
const HOME = 'https://catalog.test/v2/soroe-search/';
const originals = {
  fetch: globalThis.fetch,
  postMessage: globalThis.postMessage,
  caches: globalThis.caches,
  location: globalThis.location,
};

let files: Record<string, Uint8Array | string> = {};
let fetched: string[] = [];
let isOffline = false;
/** What the browser keeps, by address. */
let kept = new Map<string, Response>();
const waiting: ((message: unknown) => void)[] = [];

const urlOf = (request: Request | URL | string): string =>
  request instanceof Request ? request.url : String(request);
const cache = {
  match: (request: URL) => Promise.resolve(kept.get(urlOf(request))?.clone()),
  put: (request: URL, response: Response) => {
    kept.set(urlOf(request), response);
    return Promise.resolve();
  },
  keys: () => Promise.resolve([...kept.keys()].map((url) => new Request(url))),
  delete: (request: Request) => Promise.resolve(kept.delete(urlOf(request))),
};

const nextMessage = (): Promise<unknown> => {
  const { promise, resolve } = Promise.withResolvers<unknown>();
  waiting.push(resolve);
  return promise;
};
const send = (data: unknown): void => {
  globalThis.dispatchEvent(new MessageEvent('message', { data }));
};
const load = (request: Request | URL | string): Promise<Response> => {
  const name = urlOf(request).slice(HOME.length);
  fetched.push(name);
  const file = files[name];
  if (isOffline || file === undefined) return Promise.resolve(new Response('', { status: 404 }));
  return Promise.resolve(new Response(new Blob([file as BlobPart])));
};

beforeAll(async () => {
  files = await makeSearchFiles({
    parts: [
      { kind: 'component', id: 'forms-login', name: 'Login', text: 'Asks who you are.' },
      { kind: 'component', id: 'data-spark', name: 'Spark', text: 'A tiny chart of weeks.' },
    ],
    index: {
      entries: Object.fromEntries(
        ['Forms/Login', 'Data/Spark'].map((title) => {
          const id = `${title.toLowerCase().replace('/', '-')}--basic`;
          return [id, { id, type: 'story', title, name: 'Basic' }];
        }),
      ),
    },
    root,
  });
  Object.assign(globalThis, {
    fetch: load,
    caches: { open: () => Promise.resolve(cache) },
    location: { href: `${HOME}worker.js` },
    postMessage: (message: unknown) => {
      waiting.shift()?.(message);
    },
  });
}, 30_000);
beforeEach(() => {
  fetched = [];
  isOffline = false;
});
afterAll(async () => {
  Object.assign(globalThis, originals);
  await rm(root, { recursive: true, force: true });
});

test('openFiles: keeps what it downloads, by name, and drops what an earlier build has left', async () => {
  kept = new Map([['https://catalog.test/vectors-old.bin', new Response('old')]]);
  const store = await openFiles(new URL(HOME), 'test');
  const findings = await store.json(Findings, 'findings');
  expect(findings.map(({ id }) => String(id))).toEqual([
    'forms-login',
    'data-spark',
    'forms-login--basic',
    'data-spark--basic',
  ]);
  expect(await store.bytes('vectors')).toHaveLength(4 * DIMENSIONS);
  expect(fetched).toHaveLength(3);

  // The next visit asks for the list only
  const again = await openFiles(new URL(HOME), 'test');
  expect(await again.json(Findings, 'findings')).toEqual(findings);
  expect(fetched).toHaveLength(4);
  await again.tidy();
  expect([...kept.keys()].map((url) => url.replace(/-[\da-f]+\.bin$/u, ''))).toEqual([
    'https://catalog.test/findings',
    'https://catalog.test/vectors',
  ]);
});

test('openFiles: a browser that keeps nothing downloads each time; what cannot be read is an error', async () => {
  const none = { open: () => Promise.reject(new Error('a private window')) };
  Object.assign(globalThis, { caches: none });
  try {
    const store = await openFiles(new URL(HOME), 'test');
    await store.tidy();
    expect(await store.bytes('vectors')).toHaveLength(4 * DIMENSIONS);
    expect(await store.bytes('vectors')).toHaveLength(4 * DIMENSIONS);
    expect(fetched).toHaveLength(3);
    await expect(store.json(Findings, 'names')).rejects.toThrow();
    await expect(store.bytes('no-such-kind')).rejects.toThrow('404');
    isOffline = true;
    await expect(openFiles(new URL(HOME), 'test')).rejects.toThrow('cannot be read');
  } finally {
    Object.assign(globalThis, { caches: { open: () => Promise.resolve(cache) } });
  }
});

test('the worker answers the latest question, and says so when the files do not come', async () => {
  await import('../../../packages/addon-semantic-search/src/worker');
  isOffline = true;
  const failed = nextMessage();
  send({ id: 1, query: 'a chart' });
  expect(await failed).toEqual({
    id: 1,
    error: 'Error: the files of the search cannot be read',
  });

  isOffline = false;
  const answered = nextMessage();
  send({ id: 2, query: 'who are you' });
  send({ id: 3, query: 'a graph of the last month' });
  const best = { id: 'data-spark' };
  expect(await answered).toMatchObject({ id: 3, findings: [best, expect.anything()] });
}, 30_000);
