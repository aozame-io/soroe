import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { startDevServer, type DevServer } from '../src/server';

let dir: string;
let srv: DevServer;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'wc-dev-'));
  await Bun.write(
    join(dir, 'src/Hello.stories.ts'),
    `export default { title: 'Hello' };\nexport const World = { render: () => '<p>hi</p>' };\n`,
  );
  srv = await startDevServer({ cwd: dir, renderer: 'vanilla', port: 16_006 });
});
afterAll(async () => {
  await srv.close();
  await rm(dir, { recursive: true, force: true });
});

test('serves manager, preview and index', async () => {
  expect(await (await fetch(srv.url)).text()).toContain('__WEB_CATALOG_CONFIG__');
  expect((await fetch(`${srv.url  }iframe.html`)).status).toBe(200);
  const index = await (await fetch(`${srv.url  }index.json`)).json();
  expect(Object.keys(index.entries)).toEqual(['hello--docs', 'hello--world']);
});

test('picks up new stories and notifies clients over websocket', async () => {
  const ws = new WebSocket(`${srv.url.replace('http', 'ws')  }__web-catalog/ws`);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  const msg = new Promise<any>((r) =>
    ws.addEventListener('message', (e) => r(JSON.parse(e.data as string)), { once: true }),
  );
  await Bun.write(
    join(dir, 'src/Hello.stories.ts'),
    `export default { title: 'Hello' };\nexport const World = {};\nexport const Moon = {};\n`,
  );
  const m = await msg;
  expect(m.type).toBe('index');
  expect(m.indexChanged).toBe(true);
  const index = await (await fetch(`${srv.url  }index.json`)).json();
  expect(Object.keys(index.entries)).toContain('hello--moon');
  ws.close();
});
