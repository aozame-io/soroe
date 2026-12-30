/**
 * The MCP server of a built catalog (src/server/tools/published.ts): as the Cloudflare function that
 * `build --mcp cloudflare` writes. On this machine: ./mcpStdio.test.ts.
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { buildIndex } from '../../src/compile/indexer/indexer';
import { buildStatic } from '../../src/server/build/static';
import { loadConfig } from '../../src/server/config/config';
import { cloudflareWorker } from '../../src/server/tools/edge/cloudflare';
import { mcpResponse } from '../../src/server/tools/mcp';
import { toolSources } from '../../src/server/tools/sources';
import { pick } from '../support/helpers';

const fixture = join(import.meta.dir, '../fixtures/manifest');
const outDir = join(tmpdir(), `soroe-published-${process.pid}`);

type Worker = { fetch: (req: Request, env: object) => Promise<Response> };
let worker: Worker;
/** The script the build wrote, and the code it is bundled from (which the coverage sees). */
const workers: Record<'written' | 'source', Worker | undefined> = {
  written: undefined,
  source: cloudflareWorker('0.0.0'),
};
let files: string[];
/** The static files the function read, by path. */
let read: string[] = [];
const ASSETS = {
  async fetch(input: Request | string): Promise<Response> {
    const { pathname } = new URL(typeof input === 'string' ? input : input.url);
    read.push(decodeURIComponent(pathname));
    // the catalog may be in a folder of the site
    const file = Bun.file(join(outDir, decodeURIComponent(pathname).replace('/docs/ui/', '/')));
    return (await file.exists()) ? new Response(file) : new Response('', { status: 404 });
  },
};

beforeAll(async () => {
  const built = await buildStatic({ cwd: fixture, outDir, quiet: true, mcp: 'cloudflare' });
  ({ files } = built);
  const mod: unknown = await import(join(outDir, '_worker.js'));
  const made = pick(mod, 'default');
  if (typeof pick(made, 'fetch') !== 'function') throw new Error('no worker');
  workers.written = made as Worker;
});
afterAll(() => rm(outDir, { recursive: true, force: true }));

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

const AT = 'https://ui.example.com/mcp';
async function edge(name: string, args: object = {}, url = AT): Promise<unknown> {
  read = [];
  const res = await worker.fetch(post(url, callOf(name, args)), { ASSETS });
  const body: unknown = await res.json();
  return body;
}

describe.each(['written', 'source'] as const)(
  'the function of build --mcp cloudflare (%s)',
  (kind) => {
    beforeAll(() => {
      const picked = workers[kind];
      if (picked === undefined) throw new Error('no worker');
      worker = picked;
    });

    test('the build adds the script, its routes and what is not a static file', async () => {
      expect(files).toContain('_worker.js');
      expect(await Bun.file(join(outDir, '_routes.json')).json()).toEqual({
        version: 1,
        include: ['/mcp'],
        exclude: [],
      });
      expect(await Bun.file(join(outDir, '.assetsignore')).text()).toBe(
        '_worker.js\n_routes.json\n',
      );
      // runs where there is neither Bun nor Node
      const script = await Bun.file(join(outDir, '_worker.js')).text();
      expect(script).not.toMatch(/\bBun\.|from\s*["']node:|require\(/u);
      const plain = await buildStatic({ cwd: fixture, check: true, quiet: true });
      expect(plain.files).not.toContain('_worker.js');
    });

    test('an unknown host, and a build without manifests, are refused', async () => {
      const options = { cwd: fixture, check: true, quiet: true };
      await expect(buildStatic({ ...options, mcp: 'elsewhere' })).rejects.toThrow(
        '--mcp must be one of: cloudflare',
      );
      await expect(
        buildStatic({ ...options, mcp: 'cloudflare', features: { componentsManifest: false } }),
      ).rejects.toThrow('--mcp needs the manifests');
    });

    test('offers the tools that need only the published files', async () => {
      const res = await worker.fetch(post(AT, { jsonrpc: '2.0', id: 1, method: 'tools/list' }), {
        ASSETS,
      });
      const tools = pick(await res.json(), 'result', 'tools');
      expect(Array.isArray(tools) ? tools.map((t) => pick(t, 'name')) : []).toEqual([
        'stories-preview',
        'docs-list',
        'docs-show',
        'docs-show-story',
        'docs-search',
      ]);
      const hello = await worker.fetch(
        post(AT, { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
        { ASSETS },
      );
      const info: unknown = await hello.json();
      expect(pick(info, 'result', 'serverInfo', 'name')).toBe('soroe');
      expect(String(pick(info, 'result', 'instructions'))).toContain('**docs-search**');
    });

    test('the docs tools answer as the dev server does, reading only the entry asked for', async () => {
      const dev = toolSources(async () => {
        const config = await loadConfig(fixture);
        const { index } = await buildIndex(config);
        return { config, index };
      });
      const local = async (name: string, args: object): Promise<string> => {
        const res = await mcpResponse(post('http://localhost/mcp', callOf(name, args)), dev);
        return text(await res.json());
      };
      const calls: [string, object][] = [
        ['docs-list', {}],
        ['docs-list', { withStoryIds: true }],
        ['docs-show', { id: 'components-button' }],
        ['docs-show', { id: 'guides-introduction--docs' }],
        ['docs-show', { id: 'components-button--docs' }],
        ['docs-show-story', { storyId: 'components-button--primary' }],
        ['docs-show', { id: 'components-buton' }],
      ];
      // oxlint-disable-next-line no-restricted-syntax -- `read` is one call's: the next one waits for it
      for (const [name, args] of calls) {
        // eslint-disable-next-line no-await-in-loop -- `read` is one call's
        expect(text(await edge(name, args))).toBe(await local(name, args));
      }
      await edge('docs-list');
      expect(read.toSorted()).toEqual(['/manifests/components.json', '/manifests/docs.json']);
      await edge('docs-show', { id: 'components-button' });
      expect(read.filter((p) => p.startsWith('/services/')).length).toBeLessThanOrEqual(3);
      expect(read.every((p) => !p.includes('secret'))).toBe(true);
    });

    test('docs-search finds components, props, stories and pages by their text', async () => {
      const found = text(await edge('docs-search', { query: 'BUTTONS action' }));
      expect(found).toStartWith('# Results for "BUTTONS action"\n\n- component Button');
      expect(found).toContain('docs-show {"id":"components-button"}');
      expect(read.toSorted()).toEqual([
        '/manifests/components.json',
        '/manifests/docs.json',
        '/soroe-search.json',
      ]);
      // kept out of the manifests with `!manifest`: the docs tools could not show it
      expect(text(await edge('docs-search', { query: 'main action' }))).toStartWith('No results');
      const story = text(await edge('docs-search', { query: 'button', limit: 1 }));
      expect(story.split('\n- ').length).toBe(2);
      expect(story).toMatch(/\d+ more: narrow the query\.$/u);
      const none = await edge('docs-search', { query: 'zeppelin' });
      expect(text(none)).toStartWith('No results for "zeppelin".');
      expect(pick(none, 'result', 'isError')).toBeUndefined();
      const empty = await edge('docs-search', { query: '  ' });
      expect(pick(empty, 'result', 'isError')).toBe(true);
    });

    test('stories-preview links to the published catalog, at its sub-path too', async () => {
      const links = await edge(
        'stories-preview',
        {
          stories: [
            {
              storyId: 'components-button--primary',
              props: { label: 'Hi' },
              globals: { theme: 'dark' },
            },
            { storyId: 'components-button--nope' },
            { absoluteStoryPath: '/x/Button.stories.tsx', exportName: 'Primary' },
          ],
        },
        'https://example.com/docs/ui/mcp',
      );
      const [first, second, third] = text(links).split('\n\n');
      expect(first).toBe(
        'https://example.com/docs/ui/?path=/story/components-button--primary&args=label:Hi&globals=theme:dark',
      );
      expect(second).toStartWith(
        'No story found for story ID "components-button--nope". Did you mean "components-button--',
      );
      expect(third).toStartWith('Pass `storyId`');
      expect(read).toEqual(['/docs/ui/index.json']);
    });

    test('other paths are the files, any website may ask, and the binding is needed', async () => {
      const page = await worker.fetch(new Request('https://ui.example.com/index.json'), { ASSETS });
      expect(pick(await page.json(), 'v')).toBe(5);
      const asked = await worker.fetch(new Request(AT, { method: 'OPTIONS' }), { ASSETS });
      expect(asked.status).toBe(204);
      expect(asked.headers.get('access-control-allow-origin')).toBe('*');
      const answered = await worker.fetch(post(AT, { jsonrpc: '2.0', id: 1, method: 'ping' }), {
        ASSETS,
      });
      expect(answered.headers.get('access-control-allow-origin')).toBe('*');
      const browser = await worker.fetch(new Request(AT, { headers: { accept: 'text/html' } }), {
        ASSETS,
      });
      expect(await browser.text()).toContain(`claude mcp add --transport http soroe ${AT}`);
      const unbound = await worker.fetch(new Request(AT), {});
      expect(unbound.status).toBe(500);
    });
  },
);
