import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { isRecord } from '../src/guards';
import { startDevServer, type DevServer } from '../src/server';
import { entryIds, fetchJson } from './helpers';

let dir: string;
let srv: DevServer;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'wc-dev-'));
  await Bun.write(
    join(dir, 'src/Hello.stories.ts'),
    `export default { title: 'Hello' };\nexport const World = { render: () => '<p>hi</p>' };\n`,
  );
  // A module mock: the in-process server can't apply it (only `web-catalog dev` can) and says so.
  await Bun.write(join(dir, 'src/lib.ts'), 'export const id = () => 1;\n');
  await Bun.write(
    join(dir, 'web-catalog.config.ts'),
    "export default { mocks: ['./src/lib.ts'] };\n",
  );
  await Bun.write(join(dir, '.web-catalog/manager.ts'), "globalThis.__wcMarker = 'first';\n");
  srv = await startDevServer({ cwd: dir, renderer: 'vanilla', port: 16_006 });
});
afterAll(async () => {
  await srv.close();
  await rm(dir, { recursive: true, force: true });
});

test('serves manager, preview and index', async () => {
  const manager = await fetch(srv.url);
  expect(await manager.text()).toContain('id="wc-config"');
  const iframe = await fetch(`${srv.url}iframe.html`);
  expect(iframe.status).toBe(200);
  expect(entryIds(await fetchJson(`${srv.url}index.json`))).toEqual([
    'hello--docs',
    'hello--world',
  ]);
});

test('picks up new stories and notifies clients over websocket', async () => {
  const ws = new WebSocket(`${srv.url.replace('http', 'ws')}__web-catalog/ws`);
  const opened = Promise.withResolvers<undefined>();
  ws.addEventListener('open', () => opened.resolve(undefined), { once: true });
  await opened.promise;
  const received = Promise.withResolvers<unknown>();
  ws.addEventListener('message', (e) => received.resolve(JSON.parse(String(e.data))), {
    once: true,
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

test('reloads the config file (and notices changed mocks)', async () => {
  const rebuilt = srv.rebuild();
  await Bun.write(
    join(dir, 'web-catalog.config.ts'),
    "export default { title: 'Renamed', mocks: [] };\n",
  );
  await rebuilt;
  const res = await fetch(srv.url);
  expect(await res.text()).toContain('Renamed');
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
  const ws = new WebSocket(`${srv.url.replace('http', 'ws')}__web-catalog/ws`);
  const opened = Promise.withResolvers<undefined>();
  ws.addEventListener('open', () => opened.resolve(undefined), { once: true });
  await opened.promise;
  const reload = Promise.withResolvers<undefined>();
  ws.addEventListener('message', (e) => {
    const m: unknown = JSON.parse(String(e.data));
    if (isRecord(m) && m['type'] === 'reload') reload.resolve(undefined);
  });
  await Bun.write(join(dir, '.web-catalog/manager.ts'), "globalThis.__wcMarker = 'second';\n");
  await reload.promise;
  const after = await managerScript();
  expect(await after.text()).toContain('second');
  ws.close();
});
