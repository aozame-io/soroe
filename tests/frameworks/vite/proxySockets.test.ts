/** The sockets of `server.proxy`: who may open one, and what the other server gets to see. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { devProxy, type ProxyRule } from '../../../src/compile/vite/devProxy';
import { startDevServer } from '../../../src/server/dev/server';
import { LOCAL_ONLY } from '../../../src/shared/request/hosts';
import { removeProjects } from '../../support/styleProject';
import { readProject, SOROE_CONFIG } from '../../support/viteProjects';

/** The headers of the upgrades the other server got, by path. */
const seen = new Map<string, Headers>();

/** The other server: greets at once, and chooses the subprotocol `second` on that path. */
const backend = Bun.serve({
  port: 0,
  fetch(req, server) {
    const { pathname } = new URL(req.url);
    seen.set(pathname, new Headers(req.headers));
    if (pathname === '/api/refuse') return new Response('no', { status: 401 });
    const chosen = pathname === '/api/second' ? { 'sec-websocket-protocol': 'second' } : {};
    return server.upgrade(req, { data: undefined, headers: chosen }) ? undefined : new Response();
  },
  websocket: {
    open(ws) {
      ws.send('hello');
    },
    message(ws, data) {
      if (data === 'bye') ws.close();
      else ws.send(data);
    },
  },
});

let dev: Awaited<ReturnType<typeof startDevServer>>;
beforeAll(async () => {
  const target = `http://localhost:${String(backend.port)}`;
  const proxy = {
    '/api': { target, ws: true, headers: { 'X-Added': 'yes' } },
    '/changed': { target, ws: true, changeOrigin: true, headers: { Origin: 'http://rule.test' } },
  };
  const config = await readProject(
    {
      'soroe.config.ts': SOROE_CONFIG.replace('};', ', port: 0 };'),
      'vite.config.js': `export default { server: { proxy: ${JSON.stringify(proxy)} } };`,
      'src/a.stories.ts': "export const A = { render: () => '<p>a</p>' };",
    },
    'development',
  );
  dev = await startDevServer({ cwd: config.root });
});
afterAll(async () => {
  await dev.close();
  await backend.stop(true);
  await removeProjects();
});

type Opened = { socket: WebSocket; first: string };

/** Opens a socket through the dev server: the socket with its first message, or undefined. */
function open(path: string, options: Bun.WebSocketOptions = {}): Promise<Opened | undefined> {
  const { promise, resolve } = Promise.withResolvers<Opened | undefined>();
  // Bun's `WebSocket` takes options, which the DOM's types do not know
  const url = new URL(path, dev.url.replace('http', 'ws'));
  const socket = new WebSocket(url, options as unknown as string[]);
  socket.addEventListener('message', (event) => {
    resolve({ socket, first: String(event.data) });
  });
  socket.addEventListener('close', () => {
    resolve(undefined);
  });
  return promise;
}

/** The status of the answer to an upgrade, which a `WebSocket` does not tell. */
async function statusOf(path: string, headers: Record<string, string>): Promise<number> {
  const response = await fetch(new URL(path, dev.url), {
    headers: {
      connection: 'Upgrade',
      upgrade: 'websocket',
      'sec-websocket-version': '13',
      'sec-websocket-key': Buffer.alloc(16, 1).toString('base64'),
      ...headers,
    },
  });
  return response.status;
}

describe('who may open a proxied socket', () => {
  test.each(['http://evil.test', 'null', 'http://localhost:1'])(
    'not a page of another origin (%s)',
    async (origin) => {
      const opened = await open('/api/other', { headers: { origin } });
      expect(opened).toBeUndefined();
      expect(await statusOf('/api/other', { origin })).toBe(403);
      expect(seen.has('/api/other')).toBe(false);
    },
  );

  test("the catalog's own page, whose Origin the other server sees", async () => {
    const { origin } = new URL(dev.url);
    const opened = await open('/api/own', { headers: { origin } });
    expect(opened?.first).toBe('hello');
    expect(seen.get('/api/own')?.get('origin')).toBe(origin);
    opened?.socket.close();
  });

  test('a client that sends no Origin', async () => {
    const opened = await open('/api/none');
    expect(opened?.first).toBe('hello');
    expect(seen.get('/api/none')?.has('origin')).toBe(false);
    opened?.socket.close();
  });
});

describe('what the other server gets', () => {
  test("the client's headers, its Host, and the headers of the rule", async () => {
    const opened = await open('/api/headers', {
      headers: { cookie: 'session=1; b=2', authorization: 'Bearer test' },
    });
    const headers = seen.get('/api/headers');
    expect(headers?.get('cookie')).toBe('session=1; b=2');
    expect(headers?.get('authorization')).toBe('Bearer test');
    expect(headers?.get('x-added')).toBe('yes');
    expect(headers?.get('host')).toBe(new URL(dev.url).host);
    opened?.socket.close();
  });

  test("with changeOrigin its own Host; a rule's header replaces the client's", async () => {
    const opened = await open('/changed/x', { headers: { origin: new URL(dev.url).origin } });
    const headers = seen.get('/changed/x');
    expect(headers?.get('host')).toBe(`localhost:${String(backend.port)}`);
    expect(headers?.get('origin')).toBe('http://rule.test');
    opened?.socket.close();
  });

  test('the subprotocols, of which the client gets the one it chose', async () => {
    const opened = await open('/api/second', { protocols: ['first', 'second'] });
    expect(seen.get('/api/second')?.get('sec-websocket-protocol')).toBe('first, second');
    expect(opened?.first).toBe('hello');
    expect(opened?.socket.protocol).toBe('second');
    opened?.socket.close();
  });

  test('a list of subprotocols with an empty or a repeated name', async () => {
    const status = await statusOf('/api/list', { 'sec-websocket-protocol': 'first, first,' });
    expect(status).toBe(101);
    expect(seen.get('/api/list')?.get('sec-websocket-protocol')).toBe('first');
  });
});

describe('the end of a proxied socket', () => {
  test('the other server closing it closes it for the client', async () => {
    const opened = await open('/api/bye');
    const closed = Promise.withResolvers<boolean>();
    opened?.socket.addEventListener('close', () => {
      closed.resolve(true);
    });
    opened?.socket.send('bye');
    expect(await closed.promise).toBe(true);
  });

  test('one that the other server refuses is not opened', async () => {
    expect(await statusOf('/api/refuse', {})).toBe(502);
  });
});

test.skipIf(Bun.which('openssl') === null)(
  'secure: false accepts a certificate that cannot be verified',
  async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-proxy-'));
    const [key, cert] = [join(dir, 'key.pem'), join(dir, 'cert.pem')];
    const files = ['-subj', '/CN=localhost', '-keyout', key, '-out', cert];
    const made = Bun.spawnSync(
      ['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', ...files],
      { stdout: 'ignore', stderr: 'ignore' },
    );
    expect(made.exitCode).toBe(0);
    const target = Bun.serve({
      port: 0,
      tls: { key: Bun.file(key), cert: Bun.file(cert) },
      fetch: (req, server) => (server.upgrade(req) ? undefined : new Response()),
      websocket: { message: () => undefined },
    });
    const rule = (path: string, secure: boolean): ProxyRule => ({
      matches: (asked) => asked === path,
      target: `https://localhost:${String(target.port)}`,
      changeOrigin: false,
      rewrite: (asked) => asked,
      headers: {},
      secure,
      ws: true,
    });
    const proxy = devProxy(
      () => [rule('/loose', false), rule('/strict', true)],
      () => LOCAL_ONLY,
    );
    const front = Bun.serve({
      port: 0,
      fetch: (req, server) => proxy.respond(req, server as never) ?? new Response(),
      websocket: { message: () => undefined },
    });
    const opens = (path: string): Promise<boolean> => {
      const { promise, resolve } = Promise.withResolvers<boolean>();
      const socket = new WebSocket(`ws://localhost:${String(front.port)}${path}`);
      socket.addEventListener('open', () => {
        resolve(true);
      });
      socket.addEventListener('close', () => {
        resolve(false);
      });
      return promise;
    };
    try {
      expect(await opens('/loose')).toBe(true);
      expect(await opens('/strict')).toBe(false);
    } finally {
      await front.stop(true);
      await target.stop(true);
      await rm(dir, { recursive: true, force: true });
    }
  },
);
