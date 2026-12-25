/**
 * Who the dev server answers (src/request/hosts.ts): requests as a website would send them, by DNS
 * rebinding (its own name in `Host`) or from its own page (its `Origin`).
 */
import { afterAll, beforeAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { startDevServer, type DevServer } from '../../src/dev/server';

let dir: string;
let srv: DevServer;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-dev-hosts-'));
  await Bun.write(
    join(dir, 'src/Hello.stories.ts'),
    `export default { title: 'Hello', tags: ['autodocs'] };\nexport const World = { render: () => '<p>hi</p>' };\n`,
  );
  await Bun.write(join(dir, 'public/hello.txt'), 'static hello');
  srv = await startDevServer({ cwd: dir, renderer: 'vanilla', port: 0 });
});
afterAll(async () => {
  await srv.close();
  await rm(dir, { recursive: true, force: true });
});

const statusOf = async (res: Promise<Response>): Promise<number> => {
  const answer = await res;
  return answer.status;
};

const PATHS = [
  '',
  'index.html',
  'iframe.html',
  'index.json',
  'hello.txt',
  'manifests/components.json',
  'soroe-search.json',
  '__soroe/changes',
  '__soroe/review',
  '__soroe/docgen?spec=nope&name=X&from=src',
  'mcp',
  'nothing-here',
];

test('a website that points its own name at this machine gets nothing (DNS rebinding)', async () => {
  const host = `evil.example:${new URL(srv.url).port}`;
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ、どの道が開いていたか分かるように
  for (const path of PATHS) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const res = await fetch(`${srv.url}${path}`, { headers: { host } });
    expect([path, res.status]).toEqual([path, 403]);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    expect(await res.text()).not.toContain('wsToken');
  }
  const json = { host, origin: `http://${host}`, 'content-type': 'application/json' };
  const post = (path: string, body: unknown): Promise<Response> =>
    fetch(`${srv.url}${path}`, { method: 'POST', headers: json, body: JSON.stringify(body) });
  const before = await Bun.file(join(dir, 'src/Hello.stories.ts')).text();
  const saved = await post('__soroe/save-story', {
    csfId: 'hello--world',
    name: 'Pwned',
    args: {},
  });
  expect(saved.status).toBe(403);
  expect(await Bun.file(join(dir, 'src/Hello.stories.ts')).text()).toBe(before);
  expect(await statusOf(post('__soroe/open-in-editor', { file: 'src/Hello.stories.ts' }))).toBe(
    403,
  );
  expect(await statusOf(post('mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }))).toBe(403);
  // the same requests under this machine's names are answered
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ、どの道が開いていたか分かるように
  for (const name of ['localhost', '127.0.0.1', 'catalog.localhost']) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const res = await fetch(`${srv.url}index.json`, {
      headers: { host: `${name}:${new URL(srv.url).port}` },
    });
    expect([name, res.status]).toEqual([name, 200]);
  }
});

test('other websites cannot read the catalog, write to it or listen to its socket', async () => {
  const evil = { origin: 'https://evil.example' };
  // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ、どの道が開いていたか分かるように
  for (const path of ['index.json', 'manifests/components.json', 'soroe-search.json']) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const res = await fetch(`${srv.url}${path}`, { headers: evil });
    expect([path, res.headers.get('access-control-allow-origin')]).toEqual([path, null]);
    // a catalog on this machine composes it (`refs`)
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const local = await fetch(`${srv.url}${path}`, {
      headers: { origin: 'http://localhost:7007' },
    });
    expect(local.headers.get('access-control-allow-origin')).toBe('http://localhost:7007');
    expect(local.headers.get('vary')).toBe('Origin');
  }
  const before = await Bun.file(join(dir, 'src/Hello.stories.ts')).text();
  const saved = await fetch(`${srv.url}__soroe/save-story`, {
    method: 'POST',
    headers: { ...evil, 'content-type': 'application/json' },
    body: JSON.stringify({ csfId: 'hello--world', name: 'Pwned', args: {} }),
  });
  expect(saved.status).toBe(403);
  expect(await Bun.file(join(dir, 'src/Hello.stories.ts')).text()).toBe(before);

  // the handshake by hand: a browser's WebSocket cannot choose its Origin
  const opens = (origin: string | undefined): Promise<boolean> => {
    const done = Promise.withResolvers<boolean>();
    const { hostname, port } = new URL(srv.url);
    const req = request({
      hostname,
      port,
      path: '/__soroe/ws',
      headers: {
        connection: 'Upgrade',
        upgrade: 'websocket',
        'sec-websocket-version': '13',
        'sec-websocket-key': Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString(
          'base64',
        ),
        ...(origin === undefined ? {} : { origin }),
      },
    });
    req.on('upgrade', (_res, upgraded) => {
      upgraded.destroy();
      done.resolve(true);
    });
    req.on('response', (res) => {
      res.resume();
      done.resolve(false);
    });
    req.on('error', () => done.resolve(false));
    req.end();
    return done.promise;
  };
  expect(await opens('https://evil.example')).toBe(false);
  expect(await opens('http://localhost:3000')).toBe(false);
  expect(await opens(srv.url.slice(0, -1))).toBe(true);
  expect(await opens(undefined)).toBe(true);
});

test('core.allowedHosts names the hosts of a proxy; true stops the check', async () => {
  const project = await mkdtemp(join(tmpdir(), 'soroe-dev-hosts-'));
  await Bun.write(
    join(project, 'src/A.stories.ts'),
    'export default {};\nexport const One = {};\n',
  );
  const start = async (core: string): Promise<DevServer> => {
    const configDir = `c-${core.replaceAll(/\W/gu, '')}`;
    await Bun.write(
      join(project, configDir, 'soroe.config.ts'),
      `export default { core: ${core} };\n`,
    );
    return startDevServer({ cwd: project, configDir, renderer: 'vanilla', port: 0 });
  };
  const status = async (dev: DevServer, host: string): Promise<number> => {
    const res = await fetch(`${dev.url}index.json`, { headers: { host } });
    return res.status;
  };
  const listed = await start("{ allowedHosts: ['catalog.example.com', '.corp.example'] }");
  const open = await start('{ allowedHosts: true }');
  try {
    expect(await status(listed, 'catalog.example.com')).toBe(200);
    expect(await status(listed, 'a.corp.example:8443')).toBe(200);
    expect(await status(listed, 'evil.example')).toBe(403);
    expect(await status(open, 'evil.example')).toBe(200);
    // the page behind the proxy may save a story, another site may not
    const save = (origin: string): Promise<Response> =>
      fetch(`${listed.url}__soroe/save-story`, {
        method: 'POST',
        headers: { origin, 'content-type': 'application/json' },
        body: JSON.stringify({ csfId: 'nope', args: {} }),
      });
    expect(await statusOf(save('https://catalog.example.com'))).toBe(422);
    expect(await statusOf(save('https://evil.example'))).toBe(403);
  } finally {
    await listed.close();
    await open.close();
    await rm(project, { recursive: true, force: true });
  }
});

test('core.crossOriginIsolated sends COOP and COEP with the pages and static files', async () => {
  const project = await mkdtemp(join(tmpdir(), 'soroe-dev-isolated-'));
  await Bun.write(
    join(project, 'src/A.stories.ts'),
    'export default {};\nexport const One = {};\n',
  );
  await Bun.write(join(project, 'public/file.txt'), 'static');
  await Bun.write(
    join(project, 'on/soroe.config.ts'),
    'export default { core: { crossOriginIsolated: true } };\n',
  );
  await Bun.write(join(project, 'off/soroe.config.ts'), 'export default { core: {} };\n');
  const start = (configDir: string): Promise<DevServer> =>
    startDevServer({ cwd: project, configDir, renderer: 'vanilla', port: 0 });
  const headers = async (dev: DevServer, path: string): Promise<(string | null)[]> => {
    const res = await fetch(`${dev.url}${path}`);
    await res.text();
    return [
      res.headers.get('cross-origin-opener-policy'),
      res.headers.get('cross-origin-embedder-policy'),
    ];
  };
  const on = await start('on');
  const off = await start('off');
  try {
    const paths = ['', 'iframe.html', 'file.txt'];
    expect(await Promise.all(paths.map((path) => headers(on, path)))).toEqual(
      paths.map(() => ['same-origin', 'require-corp']),
    );
    expect(await Promise.all(paths.map((path) => headers(off, path)))).toEqual(
      paths.map(() => [null, null]),
    );
  } finally {
    await on.close();
    await off.close();
    await rm(project, { recursive: true, force: true });
  }
});
