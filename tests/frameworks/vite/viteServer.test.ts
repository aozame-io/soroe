/** `server` and `build` of a Vite config: the dev server's proxy and headers, source maps, minifying. */
import { afterAll, describe, expect, test } from 'bun:test';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

import { devProxy, targetUrl, type ProxyRule } from '../../../src/compile/vite/devProxy';
import { buildOptions, proxyRules, serverHeaders } from '../../../src/compile/vite/serverOptions';
import { buildStatic } from '../../../src/server/build/static';
import { startDevServer } from '../../../src/server/dev/server';
import { log } from '../../../src/shared/log';
import { LOCAL_ONLY } from '../../../src/shared/request/hosts';
import { removeProjects } from '../../support/styleProject';
import { readProject, SOROE_CONFIG } from '../../support/viteProjects';

afterAll(removeProjects);

/** The other server: says what it got, and echoes on its socket. */
const backend = Bun.serve({
  port: 0,
  async fetch(req, server) {
    if (server.upgrade(req, { data: undefined })) return undefined;
    const url = new URL(req.url);
    if (url.pathname === '/empty') return new Response(null, { status: 204 });
    return Response.json(
      {
        method: req.method,
        path: url.pathname + url.search,
        host: req.headers.get('host'),
        added: req.headers.get('x-added'),
        body: await req.text(),
      },
      {
        status: url.pathname === '/missing' ? 404 : 200,
        headers: [
          ['set-cookie', 'a=1'],
          ['set-cookie', 'b=2'],
        ],
      },
    );
  },
  websocket: {
    message(ws, data) {
      ws.send(typeof data === 'string' ? `echo ${data}` : data);
    },
  },
});
afterAll(() => backend.stop(true));
const origin = `http://localhost:${String(backend.port)}`;

const viteConfig = (server: string, build = '{}'): string =>
  `export default { server: ${server}, build: ${build} };`;

async function rulesOf(proxy: string): Promise<ProxyRule[]> {
  const { vite } = await readProject({ 'vite.config.js': viteConfig(`{ proxy: ${proxy} }`) });
  return proxyRules(vite);
}

describe('server.proxy as rules', () => {
  test('a key is the start of a path, or an expression when it starts with ^', async () => {
    const [api, fallback] = await rulesOf(
      `{ '/api': '${origin}', '^/fallback/.*': { target: '${origin}/base/', changeOrigin: true, rewrite: (p) => p.replace(/^\\/fallback/, '') } }`,
    );
    expect(api?.matches('/api/users?x=1')).toBe(true);
    expect(api?.matches('/other/api')).toBe(false);
    expect(api).toMatchObject({ target: origin, changeOrigin: false, secure: true, ws: false });
    expect(fallback?.matches('/fallback/a')).toBe(true);
    expect(fallback?.matches('/x/fallback/a')).toBe(false);
    // The target's own path comes first, then the rewritten one
    expect(targetUrl(fallback as ProxyRule, '/fallback/a?b=1')).toBe(`${origin}/base/a?b=1`);
    expect(targetUrl(api as ProxyRule, '/api/socket', true)).toBe(
      `${origin.replace('http', 'ws')}/api/socket`,
    );
  });

  test('ws, secure and headers are read; what needs http-proxy itself is named', async () => {
    const warnings: string[] = [];
    const warn = log.warn.bind(log);
    log.warn = (text: string) => void warnings.push(text);
    try {
      const rules = await rulesOf(
        `{ '/socket': { target: 'ws://localhost:1', configure() {} }, '/a': { target: new URL('${origin}'), ws: true, secure: false, headers: { 'x-added': 'yes', 'x-list': ['a', 'b'], 'x-n': 1, no: {} } }, '/none': {} }`,
      );
      expect(rules.map((r) => [r.ws, r.secure, r.headers])).toEqual([
        [true, true, {}],
        [true, false, { 'x-added': 'yes', 'x-list': 'a, b', 'x-n': '1' }],
      ]);
      expect(warnings.join('\n')).toContain('configure needs Vite');
      expect(warnings.join('\n')).toContain('"/none"] has no target');
    } finally {
      log.warn = warn;
    }
  });

  test('a project without a Vite config has no rules, headers or build options', () => {
    expect(proxyRules(undefined)).toEqual([]);
    expect(serverHeaders(undefined)).toEqual({});
    expect(buildOptions(undefined)).toEqual({});
  });
});

describe('build.sourcemap and build.minify', () => {
  const read = async (build: string) => {
    const { vite } = await readProject({ 'vite.config.js': viteConfig('{}', build) });
    return buildOptions(vite);
  };

  test("are Bun's options", async () => {
    expect(await read('{}')).toEqual({});
    expect(await read('{ sourcemap: true, minify: false }')).toEqual({
      sourcemap: 'linked',
      minify: false,
    });
    expect(await read("{ sourcemap: 'inline' }")).toEqual({ sourcemap: 'inline' });
    expect(await read("{ sourcemap: 'hidden', minify: 'terser' }")).toEqual({
      sourcemap: 'external',
    });
  });

  test('soroe build writes the maps and leaves the code readable', async () => {
    const config = await readProject({
      'vite.config.js': viteConfig('{}', '{ sourcemap: true, minify: false }'),
      'src/a.stories.ts':
        "export default {};\nexport const longNameOfAStory = { render: () => '<p>a</p>' };",
    });
    const { outDir } = await buildStatic({ cwd: config.root, quiet: true });
    const assets = await readdir(join(outDir, 'assets'));
    const scripts = assets.filter((name) => name.endsWith('.js') && !name.startsWith('manager'));
    expect(assets.filter((name) => name.endsWith('.js.map')).length).toBeGreaterThan(0);
    const texts = await Promise.all(
      scripts.map((name) => Bun.file(join(outDir, 'assets', name)).text()),
    );
    expect(texts.some((text) => text.includes('longNameOfAStory = {'))).toBe(true);
    expect(texts.some((text) => text.includes('//# sourceMappingURL='))).toBe(true);
  });
});

describe('the dev server', () => {
  test('sends matching requests and sockets on, and adds server.headers to its own pages', async () => {
    const config = await readProject(
      {
        'soroe.config.ts': SOROE_CONFIG.replace('};', ', port: 0 };'),
        'vite.config.js': viteConfig(
          `{ headers: { 'cross-origin-opener-policy': 'same-origin' }, proxy: { '/api': { target: '${origin}', changeOrigin: true, ws: true, headers: { 'x-added': 'yes' } }, '/plain': '${origin}' } }`,
        ),
        'public/file.txt': 'static',
        'src/a.stories.ts': "export const A = { render: () => '<p>a</p>' };",
      },
      'development',
    );
    const dev = await startDevServer({ cwd: config.root });
    try {
      const get = (path: string, init?: RequestInit) => fetch(new URL(path, dev.url), init);
      const posted = await get('/api/users?id=1', { method: 'POST', body: 'hello' });
      expect(posted.headers.getSetCookie()).toEqual(['a=1', 'b=2']);
      expect(await posted.json()).toEqual({
        method: 'POST',
        path: '/api/users?id=1',
        host: `localhost:${String(backend.port)}`,
        added: 'yes',
        body: 'hello',
      });
      // Without changeOrigin the other server sees the dev server's name
      const plain = await get('/plain');
      expect(await plain.json()).toMatchObject({ host: new URL(dev.url).host });
      const status = async (path: string, init?: RequestInit): Promise<number> => {
        const response = await get(path, init);
        return response.status;
      };
      expect(await status('/api/../missing')).toBe(404);
      expect(await status('/api/x', { method: 'DELETE' })).toBe(200);

      const page = await get('/');
      expect(page.headers.get('cross-origin-opener-policy')).toBe('same-origin');
      const file = await get('/file.txt');
      expect([await file.text(), file.headers.get('cross-origin-opener-policy')]).toEqual([
        'static',
        'same-origin',
      ]);

      const socket = new WebSocket(new URL('/api/socket', dev.url.replace('http', 'ws')));
      const answers: unknown[] = [];
      const done = Promise.withResolvers<undefined>();
      socket.binaryType = 'arraybuffer';
      socket.addEventListener('message', (event) => {
        answers.push(
          typeof event.data === 'string'
            ? event.data
            : [...new Uint8Array(event.data as ArrayBuffer)],
        );
        if (answers.length === 2) done.resolve(undefined);
      });
      socket.addEventListener('open', () => {
        socket.send('one');
        socket.send(new Uint8Array([1, 2, 3]));
      });
      await done.promise;
      expect(answers).toEqual(['echo one', [1, 2, 3]]);
      socket.close();
      // A rule without ws leaves the socket to the dev server, which has none there
      const refused = new WebSocket(new URL('/plain/socket', dev.url.replace('http', 'ws')));
      const closed = Promise.withResolvers<undefined>();
      refused.addEventListener('close', () => closed.resolve(undefined));
      refused.addEventListener('error', () => closed.resolve(undefined));
      await closed.promise;
    } finally {
      await dev.close();
    }
  });

  test('a server that is not there, and an answer without a body', async () => {
    const rule: ProxyRule = {
      matches: (path) => path.startsWith('/gone'),
      target: 'http://localhost:1',
      changeOrigin: false,
      rewrite: (path) => path,
      headers: {},
      secure: true,
      ws: false,
    };
    const empty: ProxyRule = { ...rule, matches: (path) => path === '/empty', target: origin };
    const proxy = devProxy(
      () => [rule, empty],
      () => LOCAL_ONLY,
    );
    const server = Bun.serve({
      port: 0,
      fetch: (req, srv) => proxy.respond(req, srv as never) ?? new Response('own'),
    });
    try {
      const gone = await fetch(new URL('/gone', server.url));
      expect(gone.status).toBe(502);
      expect(await gone.text()).toContain('proxy error');
      const none = await fetch(new URL('/empty', server.url));
      expect(none.status).toBe(204);
      const own = await fetch(new URL('/other', server.url));
      expect(await own.text()).toBe('own');
    } finally {
      await server.stop(true);
    }
  });
});
