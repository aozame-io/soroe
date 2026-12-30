/**
 * The MCP server of a built catalog (src/server/tools/published.ts) on this machine: at `/mcp` of
 * `soroe preview`, and over stdio (`soroe mcp <url | folder>`).
 */
import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cli } from '../../src/cli';
import { serveDir } from '../../src/server/build/serveStatic';
import { buildStatic } from '../../src/server/build/static';
import { previewMcp } from '../../src/server/tools/previewMcp';
import { publishedMcp } from '../../src/server/tools/published';
import { runMcp } from '../../src/server/tools/stdio';
import { pick } from '../support/helpers';

const fixture = join(import.meta.dir, '../fixtures/manifest');
const outDir = join(tmpdir(), `soroe-mcp-stdio-${process.pid}`);

const post = (url: string, body: unknown): Request =>
  new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
const callOf = (name: string, args: object): object => ({
  jsonrpc: '2.0',
  id: 1,
  method: 'tools/call',
  params: { name, arguments: args },
});
const item = (list: unknown, i: number): unknown => (Array.isArray(list) ? list[i] : undefined);
const text = (reply: unknown): string =>
  String(pick(item(pick(reply, 'result', 'content'), 0), 'text'));

describe('soroe preview and soroe mcp', () => {
  let server: ReturnType<typeof Bun.serve>;
  beforeAll(async () => {
    await buildStatic({ cwd: fixture, outDir, quiet: true });
    server = serveDir(outDir, {
      port: 0,
      hostname: 'localhost',
      mcp: (req) => previewMcp(req, outDir, undefined),
    });
  });
  afterAll(async () => {
    await server.stop(true);
    await rm(outDir, { recursive: true, force: true });
  });

  test('preview answers /mcp from the build, but not to pages of other websites', async () => {
    const url = new URL('/mcp', server.url).href;
    const res = await fetch(post(url, callOf('docs-show', { id: 'components-button' })));
    expect(text(await res.json())).toStartWith('# Button');
    const link = await fetch(
      post(
        url,
        callOf('stories-preview', { stories: [{ storyId: 'components-button--primary' }] }),
      ),
    );
    expect(text(await link.json())).toBe(
      `${server.url.origin}/?path=/story/components-button--primary`,
    );
    const foreign = new Request(url, {
      method: 'POST',
      headers: { origin: 'https://evil.example' },
    });
    const refused = await fetch(foreign);
    expect(refused.status).toBe(403);
    const outside = await previewMcp(
      post(url, callOf('docs-show', { id: '../../../etc/passwd' })),
      outDir,
      undefined,
    );
    expect(pick(await outside.json(), 'result', 'isError')).toBe(true);
  });

  async function stdio(target: string[], messages: unknown[], code = 0) {
    const out: unknown[] = [];
    const said: string[] = [];
    const lines = (async function* lines() {
      // oxlint-disable-next-line no-restricted-syntax -- ジェネレーターの `yield` は、コールバックの中には書けない
      for (const m of messages) yield typeof m === 'string' ? m : JSON.stringify(m);
      await Promise.resolve();
    })();
    const done = await runMcp(target, {
      lines,
      out: { write: (line) => out.push(JSON.parse(line)) },
      err: { write: (t) => said.push(t) },
    });
    expect(done).toBe(code);
    return { out, err: said.join('') };
  }

  test('soroe mcp serves a catalog over stdio from its URL alone', async () => {
    const { out, err } = await stdio(
      [server.url.href],
      [
        { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } },
        { jsonrpc: '2.0', method: 'notifications/initialized' },
        '',
        '{',
        callOf('docs-show-story', { storyId: 'components-button--primary' }),
      ],
    );
    expect(err).toBe('');
    expect(out.length).toBe(3);
    expect(out.some((m) => pick(m, 'result', 'protocolVersion') === '2025-06-18')).toBe(true);
    expect(out.some((m) => pick(m, 'error', 'code') === -32_700)).toBe(true);
    expect(out.some((m) => text(m).includes('<Button'))).toBe(true);
  });

  test('soroe mcp reads nothing but the catalog it was given, whatever the catalog says', async () => {
    const asked: string[] = [];
    const secret = { components: { x: { description: 'SECRET' } } };
    const other = Bun.serve({
      port: 0,
      fetch(req) {
        asked.push(req.url);
        return Response.json(secret);
      },
    });
    const entry = (id: string, ref: string): object => ({
      id,
      name: id,
      docgen: { $ref: `${ref}#/components/x` },
    });
    const catalog = Bun.serve({
      port: 0,
      fetch(req) {
        const { pathname } = new URL(req.url);
        if (pathname === '/cat/manifests/components.json')
          return Response.json({
            v: 1,
            components: {
              // decoded, these leave the catalog: another host, and a folder above it
              host: entry('host', `/%2F%2F${other.url.host}/secret.json`),
              above: entry('above', '..%2F..%2Fsecret.json'),
              slash: entry('slash', '%5C%5Cevil.example%5Cx'),
            },
          });
        if (pathname === '/cat/manifests/docs.json') return Response.redirect(other.url.href, 302);
        if (pathname !== '/secret.json') return new Response('', { status: 404 });
        asked.push(req.url);
        return Response.json(secret);
      },
    });
    const { out } = await stdio(
      [new URL('/cat/', catalog.url).href],
      ['host', 'above', 'slash'].map((id) => callOf('docs-show', { id })),
    );
    await Promise.all([other.stop(true), catalog.stop(true)]);
    expect(asked).toEqual([]);
    expect(out.map((m) => text(m)).join('\n')).not.toContain('SECRET');
  });

  test('soroe mcp reads a build folder; without a URL there are no links', async () => {
    const { out } = await stdio(
      [outDir],
      [{ jsonrpc: '2.0', id: 1, method: 'tools/list' }, callOf('docs-search', { query: 'button' })],
    );
    const tools = pick(
      out.find((m) => pick(m, 'result', 'tools') !== undefined),
      'result',
      'tools',
    );
    expect(Array.isArray(tools) ? tools.map((t) => pick(t, 'name')) : []).toEqual([
      'docs-list',
      'docs-show',
      'docs-show-story',
      'docs-search',
    ]);
    expect(out.some((m) => text(m).startsWith('# Results for "button"'))).toBe(true);
  });

  test('soroe mcp says what is wrong with its target, and how it is used', async () => {
    const missing = await stdio([join(outDir, 'nowhere')], [callOf('docs-list', {})]);
    expect(missing.err).toContain('no manifests/components.json at');
    expect(text(missing.out[0])).toContain('manifests/components.json not found');
    expect(pick(missing.out[0], 'result', 'isError')).toBe(true);
    const gone = await stdio(
      [new URL('/assets/', server.url).href],
      [callOf('docs-search', { query: 'x' })],
    );
    expect(text(gone.out[0])).toContain('publishes no search texts');
    const broken = Bun.serve({ port: 0, fetch: () => new Response('', { status: 503 }) });
    const down = await stdio([broken.url.href], [callOf('docs-list', {})]);
    await broken.stop(true);
    expect(text(down.out[0])).toContain('Failed to fetch manifests/components.json: 503');
    const bare = await stdio([], [], 1);
    expect(bare.err).toContain('Usage: soroe mcp <url | folder>');
    const help = await stdio(['x', '--help'], []);
    expect(help.err).toContain('claude mcp add');
  });

  test('the tools of a published catalog, run from the sources', async () => {
    const { out } = await stdio(
      [server.url.href],
      [
        { ...callOf('docs-search', { query: 'button', limit: 1 }), id: 1 },
        { ...callOf('docs-search', { query: 'zeppelin' }), id: 2 },
        { ...callOf('docs-search', { query: ' ' }), id: 3 },
        {
          ...callOf('stories-preview', {
            stories: [
              {
                storyId: 'components-button--primary',
                props: { label: 'Hi' },
                globals: { theme: 'dark' },
              },
              { storyId: 'components-button--nope' },
              { storyId: 'nothing--here' },
              {},
            ],
          }),
          id: 4,
        },
      ],
    );
    const reply = (id: number): string => text(out.find((m) => pick(m, 'id') === id));
    expect(reply(1)).toMatch(
      /^# Results for "button"\n\n- [^\n]+\n[^\n]+\n\n\d+ more: narrow the query\.$/u,
    );
    expect(reply(2)).toStartWith('No results for "zeppelin".');
    expect(reply(3)).toBe('`query` is empty: pass one or more words.');
    const [link, close, unknown, pathOnly] = reply(4).split('\n\n');
    expect(link).toBe(
      `${server.url.href}?path=/story/components-button--primary&args=label:Hi&globals=theme:dark`,
    );
    expect(close).toStartWith(
      'No story found for story ID "components-button--nope". Did you mean "components-button--primary", ',
    );
    expect(unknown).toBe('No story found for story ID "nothing--here"');
    expect(pathOnly).toBe('Pass `storyId`: a published catalog has no story files to look in.');
  });

  test('the commands: soroe preview answers /mcp, soroe mcp needs a catalog', async () => {
    const said: string[] = [];
    const spies = (['log', 'error'] as const).map((method) =>
      spyOn(console, method).mockImplementation((...args: unknown[]) => {
        said.push(args.join(' '));
      }),
    );
    try {
      await cli(['preview', '--cwd', fixture, '-o', outDir, '-p', '16195', '--host', '127.0.0.1']);
      const res = await fetch(post('http://127.0.0.1:16195/mcp', callOf('docs-list', {})));
      expect(text(await res.json())).toStartWith('# Components');
      await cli(['mcp']);
      expect(process.exitCode).toBe(1);
    } finally {
      process.exitCode = 0;
      spies.forEach((spy) => {
        spy.mockRestore();
      });
    }
    expect(said.join('\n')).toContain('serving');
  });

  test('a tool that needs the sources says so', async () => {
    const { sources } = publishedMcp({ read: () => Promise.resolve(undefined), version: '0' });
    await expect(sources.project()).rejects.toThrow('a published catalog has none');
  });
});
