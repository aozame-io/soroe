import { afterAll, beforeAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { startDevServer, type DevServer } from '../../src/dev/server';
import { isRecord } from '../../src/guards';
import { entryIds, fetchJson } from '../helpers';

let dir: string;
let srv: DevServer;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-dev-'));
  await Bun.write(
    join(dir, 'src/Hello.stories.ts'),
    `export default { title: 'Hello', tags: ['autodocs'] };\nexport const World = { render: () => '<p>hi</p>' };\n`,
  );
  // A module mock: the in-process server can't apply it (only `soroe dev` can) and says so.
  await Bun.write(join(dir, 'src/lib.ts'), 'export const id = () => 1;\n');
  await Bun.write(join(dir, 'soroe.config.ts'), "export default { mocks: ['./src/lib.ts'] };\n");
  await Bun.write(join(dir, '.soroe/manager.ts'), "globalThis.__wcMarker = 'first';\n");
  await Bun.write(join(dir, 'soroe.config.ts'), `export default { title: 'First title' };\n`);
  await Bun.write(join(dir, 'public/hello.txt'), 'static hello');
  srv = await startDevServer({ cwd: dir, renderer: 'vanilla', port: 16_006 });
});
afterAll(async () => {
  await srv.close();
  await rm(dir, { recursive: true, force: true });
});

test('serves manager, preview and index', async () => {
  const manager = await fetch(srv.url);
  expect(await manager.text()).toContain('id="soroe-config"');
  const iframe = await fetch(`${srv.url}iframe.html`);
  expect(iframe.status).toBe(200);
  expect(entryIds(await fetchJson(`${srv.url}index.json`))).toEqual([
    'hello--docs',
    'hello--world',
  ]);
  // package docgen for the stories' docgen modules (a package the project doesn't have: null)
  const docgen = await fetch(`${srv.url}__soroe/docgen?spec=nope&name=X&from=src`);
  expect(await docgen.json()).toBeNull();
});

test('picks up new stories and notifies clients over websocket', async () => {
  const ws = new WebSocket(`${srv.url.replace('http', 'ws')}__soroe/ws`);
  const opened = Promise.withResolvers<undefined>();
  ws.addEventListener('open', () => opened.resolve(undefined), { once: true });
  await opened.promise;
  const received = Promise.withResolvers<unknown>();
  ws.addEventListener('message', (e) => {
    const msg: unknown = JSON.parse(String(e.data));
    // every page first gets the state of the test widget
    if (isRecord(msg) && msg['type'] !== 'tests') received.resolve(msg);
  });
  await Bun.write(
    join(dir, 'src/Hello.stories.ts'),
    `export default { title: 'Hello' };\nexport const World = {};\nexport const Moon = {};\n`,
  );
  const m = await received.promise;
  expect(isRecord(m) && m['type']).toBe('index');
  expect(isRecord(m) && m['indexChanged']).toBe(true);
  expect(entryIds(await fetchJson(`${srv.url}index.json`))).toContain('hello--moon');
  ws.close();
});

/** The manager script named in the manager page (its file name is content-hashed). */
async function managerScript(): Promise<Response> {
  const res = await fetch(srv.url);
  const page = await res.text();
  const src = /src="\.\/(assets\/manager-\w+\.js)"/u.exec(page)?.[1] ?? 'missing';
  return fetch(`${srv.url}${src}`);
}

test('rebuilds the manager and asks open pages to reload when the manager file changes', async () => {
  const before = await managerScript();
  expect(await before.text()).toContain('first');
  const ws = new WebSocket(`${srv.url.replace('http', 'ws')}__soroe/ws`);
  const opened = Promise.withResolvers<undefined>();
  ws.addEventListener('open', () => opened.resolve(undefined), { once: true });
  await opened.promise;
  const reload = Promise.withResolvers<undefined>();
  const indexed = Promise.withResolvers<undefined>();
  ws.addEventListener('message', (e) => {
    const m: unknown = JSON.parse(String(e.data));
    if (isRecord(m) && m['type'] === 'reload') reload.resolve(undefined);
    if (isRecord(m) && m['type'] === 'index') indexed.resolve(undefined);
  });
  await Bun.write(join(dir, '.soroe/manager.ts'), "globalThis.__wcMarker = 'second';\n");
  await reload.promise;
  const after = await managerScript();
  expect(await after.text()).toContain('second');
  // The same change ends with an `index` message: left alone, the next test's socket may get it.
  await indexed.promise;
  ws.close();
});

test('serves the manager, its script and files from public/', async () => {
  const page = await fetch(`${srv.url}index.html`);
  const html = await page.text();
  const script = /<script[^>]+src="(?:\.?\/)?(?<src>[^"]+)"/u.exec(html)?.groups?.['src'];
  expect(script).toMatch(/^assets\/manager-.+\.js$/u);
  const [managerJs, file, missing, outside, upgrade] = await Promise.all([
    fetch(`${srv.url}${script ?? ''}`),
    fetch(`${srv.url}hello.txt`),
    fetch(`${srv.url}nope.txt`),
    fetch(`${srv.url}..%2Fsoroe.config.ts`),
    fetch(`${srv.url}__soroe/ws`),
  ]);
  expect(html).toContain('First title');
  expect(managerJs.headers.get('content-type')).toContain('javascript');
  expect(await file.text()).toBe('static hello');
  expect(missing.status).toBe(404);
  expect(outside.status).toBe(404);
  expect(upgrade.status).toBe(400);
});

/** Opens the dev socket and returns a function that waits for the next message. */
async function socket(): Promise<{ next: () => Promise<Record<string, unknown>>; ws: WebSocket }> {
  const ws = new WebSocket(`${srv.url.replace('http', 'ws')}__soroe/ws`);
  const queue: Record<string, unknown>[] = [];
  let waiting: ((m: Record<string, unknown>) => void) | undefined;
  ws.addEventListener('message', (e) => {
    const m: unknown = JSON.parse(String(e.data));
    // every page first gets the state of the test widget
    if (!isRecord(m) || m['type'] === 'tests') return;
    if (waiting === undefined) queue.push(m);
    else {
      waiting(m);
      waiting = undefined;
    }
  });
  const opened = Promise.withResolvers<undefined>();
  ws.addEventListener('open', () => opened.resolve(undefined), { once: true });
  await opened.promise;
  return {
    ws,
    next: async () => {
      const queued = queue.shift();
      if (queued !== undefined) return queued;
      const p = Promise.withResolvers<Record<string, unknown>>();
      waiting = p.resolve;
      return p.promise;
    },
  };
}

test('index errors are broadcast and sent to new clients; the config file reloads', async () => {
  const quiet = spyOn(console, 'error').mockImplementation(() => undefined);
  const info = spyOn(console, 'log').mockImplementation(() => undefined);
  try {
    const a = await socket();
    const dup = "export default { title: 'Hello' };\nexport const World = {};\n";
    await Bun.write(join(dir, 'src/Copy.stories.ts'), dup);
    expect(await a.next()).toMatchObject({ type: 'error' });
    const b = await socket();
    const first = await b.next();
    expect(String(first['errors'])).toContain('Duplicate id "hello--world"');
    await rm(join(dir, 'src/Copy.stories.ts'));
    expect(await a.next()).toMatchObject({ type: 'index' });

    // Editor temp files and dot folders are ignored; the config file is reloaded.
    await Bun.write(join(dir, 'src/Hello.stories.ts~'), 'x');
    await Bun.write(join(dir, '.cache/x.txt'), 'x');
    await Bun.write(join(dir, 'soroe.config.ts'), `export default { title: 'Second title' };\n`);
    expect(await a.next()).toMatchObject({ type: 'index', files: ['soroe.config.ts'] });
    const page = await fetch(srv.url);
    expect(await page.text()).toContain('Second title');
    a.ws.close();
    b.ws.close();
  } finally {
    quiet.mockRestore();
    info.mockRestore();
  }
});

test('a busy port moves on to the next one', async () => {
  const quiet = spyOn(console, 'log').mockImplementation(() => undefined);
  const second = await startDevServer({ cwd: dir, renderer: 'vanilla', port: 16_006 });
  try {
    expect(second.url).not.toBe(srv.url);
    expect(second.server.port).toBeGreaterThan(16_006);
  } finally {
    await second.close();
    quiet.mockRestore();
  }
});

test('saves a story from the Controls panel and serves it in the index', async () => {
  await Bun.write(
    join(dir, 'src/Saved.stories.ts'),
    'export default {};\nexport const One = {};\n',
  );
  await srv.rebuild();
  const rebuilt = srv.rebuild();
  const res = await fetch(`${srv.url}__soroe/save-story`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ csfId: 'saved--one', name: 'Two', args: { label: 'x' } }),
  });
  expect(res.status).toBe(200);
  await rebuilt;
  expect(entryIds(await fetchJson(`${srv.url}index.json`))).toContain('saved--two');
});
