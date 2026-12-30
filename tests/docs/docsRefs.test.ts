/** The docs tools of a catalog that composes others (`refs`), and the HTTP side of `/mcp`. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { startDevServer, type DevServer } from '../../src/server/dev/server';
import { mcpEndpoint, refusal } from '../../src/server/request/mcpHttp';
import { mcpResponse } from '../../src/server/tools/mcp';
import type { Ref } from '../../src/shared/options/refs';
import type { Catalog } from '../../src/shared/published/load';
import { pick } from '../support/helpers';

const local: Catalog = {
  components: [
    {
      id: 'card',
      name: 'Card',
      stories: [{ id: 'card--basic', name: 'Basic', snippet: '<Card/>' }],
    },
  ],
  docs: [],
};

let design: DevServer;
let others: ReturnType<typeof Bun.serve>;
let requested: string[] = [];
let refs: Ref[];

beforeAll(async () => {
  design = await startDevServer({ cwd: join(import.meta.dir, '../fixtures/manifest'), port: 0 });
  others = Bun.serve({
    port: 0,
    fetch(req) {
      const { pathname } = new URL(req.url);
      if (pathname.startsWith('/locked/')) return new Response('', { status: 401 });
      if (pathname.startsWith('/page/'))
        return new Response('<p>', { headers: { 'content-type': 'text/html' } });
      if (pathname.startsWith('/design/')) {
        requested.push(pathname);
        return fetch(new URL(pathname.replace('/design', ''), design.url));
      }
      // manifests whose files of stories are gone, and without a docs list
      if (pathname === '/partial/manifests/components.json')
        return Response.json({
          v: 1,
          components: {
            chip: { id: 'chip', name: 'Chip', stories: { $ref: '../services/chip.json' } },
          },
        });
      if (pathname === '/empty/manifests/components.json')
        return Response.json({ v: 1, components: {} });
      return new Response('', { status: 404 });
    },
  });
  const ref = (id: string): Ref => ({
    id,
    title: `The ${id}`,
    url: `${others.url.origin}/${id}`,
    expanded: true,
  });
  refs = ['design', 'locked', 'page', 'partial', 'empty', 'gone'].map((id) => ref(id));
});
afterAll(async () => {
  await design.close();
  await others.stop(true);
});

const sources = {
  catalog: (): Promise<Catalog> => Promise.resolve(local),
  project: (): Promise<never> => Promise.reject(new Error('no project')),
  refs: (): Promise<Ref[]> => Promise.resolve(refs),
};

async function rpc(method: string, params: object): Promise<unknown> {
  const res = await mcpResponse(
    new Request('http://localhost/mcp', {
      method: 'POST',
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
    sources,
  );
  const reply: unknown = await res.json();
  return pick(reply, 'result');
}

async function call(name: string, args: object): Promise<{ text: string; failed: boolean }> {
  const result = await rpc('tools/call', { name, arguments: args });
  const content = pick(result, 'content');
  const text = Array.isArray(content) ? String(pick(content[0], 'text')) : '';
  return { text, failed: pick(result, 'isError') === true };
}

describe('docs tools with refs', () => {
  test('tools take storybookId only when the catalog composes others', async () => {
    const takes = async (): Promise<unknown> => {
      const tools = pick(await rpc('tools/list', {}), 'tools');
      const show: unknown = Array.isArray(tools)
        ? tools.find((t) => pick(t, 'name') === 'docs-show')
        : undefined;
      return pick(show, 'inputSchema', 'properties', 'storybookId', 'type');
    };
    expect(await takes()).toBe('string');
    const saved = refs;
    refs = [];
    expect(await takes()).toBeUndefined();
    const bad = await call('docs-show', { id: 'card', storybookId: 'local' });
    expect(bad.failed).toBe(true);
    refs = saved;
  });

  test('docs-list lists every source, or says why one cannot be read', async () => {
    const { text } = await call('docs-list', { withStoryIds: true });
    expect(text).toStartWith(
      '# Local\nid: local\n\n## Components\n\n- Card (card)\n  - Basic (card--basic)\n\n# The design\nid: design\n\n## Components\n\n- Button (components-button): Clickable action\n  - Primary (components-button--primary)',
    );
    expect(text).toContain('## Docs\n\n- Guides/Introduction (guides-introduction--docs)');
    expect(text).toContain(`Use its own MCP endpoint instead:\n${others.url.origin}/locked/mcp`);
    expect(text).toContain(
      'id: page\n\nerror: Failed to fetch manifests/components.json: expected',
    );
    expect(text).toContain('id: partial\n\n## Components\n\n- Chip (chip)');
    expect(text).toContain('id: empty\n\nNo components or docs entries found.');
    expect(text).toContain('id: gone\n\nerror: Failed to fetch manifests/components.json: 404');
  });

  test('docs-show reads one entry of a source, and only its files', async () => {
    requested = [];
    const { text } = await call('docs-show', { id: 'components-button', storybookId: 'design' });
    expect(text).toStartWith('# Button\n\nID: components-button');
    expect(text).toContain('label: string;');
    expect(requested.filter((p) => !p.startsWith('/design/manifests/'))).not.toEqual([]);
    expect(requested.every((p) => p.includes('/manifests/') || p.includes('button'))).toBe(true);
    const page = await call('docs-show', {
      id: 'guides-introduction--docs',
      storybookId: 'design',
    });
    expect(page.text).toContain('Welcome to the <strong>catalog</strong>.');
  });

  test('an id that only another source has is shown from there', async () => {
    const shown = await call('docs-show', { id: 'components-button' });
    expect(shown.failed).toBe(false);
    expect(shown.text).toStartWith(
      '> "components-button" is not in source "local"; showing it from source "design". Pass storybookId "design" on follow-up calls for this source.\n\n# Button',
    );
    const story = await call('docs-show-story', { storyId: 'components-button--primary' });
    expect(story.text).toContain('showing it from source "design"');
    expect(story.text).toContain('# Button - Primary');
    const back = await call('docs-show-story', { storyId: 'card--basic', storybookId: 'design' });
    expect(back.text).toContain('showing it from source "local"');
  });

  test('an id nowhere: close ones with their source, and the sources that failed', async () => {
    const { text, failed } = await call('docs-show', { id: 'design-buton-button' });
    expect(failed).toBe(true);
    expect(text).toStartWith(
      'Component or Docs Entry not found: "design-buton-button" in source "local".',
    );
    expect(text).toContain('- Button: docs-show {"id":"components-button","storybookId":"design"}');
    expect(text).toContain('Sources that could not be read:\n- locked: private, read it through');
    expect(text).toMatch(/- gone: Failed to fetch manifests\/components\.json: 404 [^\n]*\n/u);
    const story = await call('docs-show-story', { storyId: 'nope--x', storybookId: 'design' });
    expect(story.failed).toBe(true);
  });

  test('a source that is unknown, private or broken', async () => {
    const unknown = await call('docs-show', { id: 'card', storybookId: 'nope' });
    expect(unknown.failed).toBe(true);
    expect(unknown.text).toContain('Available sources: local, design, locked');
    // oxlint-disable-next-line no-restricted-syntax -- 2 つのツールを順に確かめる
    for (const [name, args] of [
      ['docs-show', { id: 'card' }],
      ['docs-show-story', { storyId: 'card--basic' }],
    ] as const) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const locked = await call(name, { ...args, storybookId: 'locked' });
      expect(locked.failed).toBe(false);
      expect(locked.text).toContain('/locked/mcp');
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const gone = await call(name, { ...args, storybookId: 'gone' });
      expect(gone.failed).toBe(true);
      expect(gone.text).toContain('404');
    }
  });
});

describe('the endpoint over HTTP', () => {
  test("its path is the addon's `endpoint` option", () => {
    const name = '@storybook/addon-mcp';
    expect(mcpEndpoint([])).toBe('/mcp');
    expect(mcpEndpoint([name])).toBe('/mcp');
    expect(mcpEndpoint([{ name, options: { endpoint: '/tools/mcp' } }])).toBe('/tools/mcp');
    ['/', 'mcp', '/a?b', 3].forEach((endpoint) => {
      expect(() => mcpEndpoint([{ name, options: { endpoint } }])).toThrow('URL pathname');
    });
  });

  test('refuses other websites and bodies that are not JSON', () => {
    const status = (origin: string | undefined, url = 'http://localhost:6006/mcp'): number =>
      refusal(new Request(url, origin === undefined ? {} : { headers: { origin } }), 'my.box')
        ?.status ?? 200;
    expect(status(undefined)).toBe(200);
    ['http://localhost:1', 'http://a.localhost', 'http://127.0.0.1', 'http://[::1]'].forEach(
      (ok) => {
        expect(status(ok)).toBe(200);
      },
    );
    expect(status('http://my.box:6006')).toBe(200);
    expect(status('http://192.168.0.2:6006', 'http://192.168.0.2:6006/mcp')).toBe(200);
    expect(status('http://192.168.0.2:6006')).toBe(403);
    // a name that resolves to this machine is still another website
    expect(status('http://evil.test', 'http://evil.test/mcp')).toBe(403);
    expect(status('http://127.evil.test')).toBe(403);
    expect(status('null')).toBe(403);
    const post = (type: string): number | undefined =>
      refusal(
        new Request('http://localhost/mcp', { method: 'POST', headers: { 'content-type': type } }),
        undefined,
      )?.status;
    expect(post('text/plain')).toBe(415);
    expect(post('application/json; charset=utf-8')).toBeUndefined();
  });

  test('the dev server uses the path and refs of the config, with a page for browsers', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'soroe-mcp-'));
    const config = {
      renderer: 'vanilla',
      addons: [{ name: '@storybook/addon-mcp', options: { endpoint: '/tools/mcp' } }],
      refs: { design: { title: 'Design', url: `${others.url.origin}/design` } },
    };
    await Bun.write(join(cwd, 'soroe.config.ts'), `export default ${JSON.stringify(config)};`);
    await Bun.write(
      join(cwd, 'src/A.stories.ts'),
      "export default { title: 'A' }; export const B = { render: () => 'b' };",
    );
    const srv = await startDevServer({ cwd, port: 0 });
    try {
      const url = new URL('/tools/mcp', srv.url);
      const page = await fetch(url, { headers: { accept: 'text/html' } });
      const html = await page.text();
      expect(html).toContain(`claude mcp add --transport http soroe ${url.href}`);
      expect(html).toContain('<code>docs-list</code>');
      const listed = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name: 'docs-list' },
        }),
      });
      expect(await listed.text()).toContain('- Button (components-button)');
      const [elsewhere, refused] = await Promise.all([
        fetch(new URL('/mcp', srv.url)),
        fetch(url, { headers: { origin: 'https://evil.test' } }),
      ]);
      expect([elsewhere.status, refused.status]).toEqual([404, 403]);
    } finally {
      await srv.close();
      await rm(cwd, { recursive: true, force: true });
    }
  });
});
