import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { startDevServer } from '../../src/server/dev/server';
import { mcpResponse } from '../../src/server/tools/mcp';
import type { Catalog } from '../../src/shared/published/load';
import { pick } from '../support/helpers';

const catalog: Catalog = {
  components: [
    {
      id: 'card',
      name: 'Card',
      import: "import { Card } from './Card';",
      stories: [{ id: 'card--basic', name: 'Basic', snippet: 'const Basic = () => <Card />;' }],
    },
  ],
  docs: [],
};
const noProject = (): Promise<never> => Promise.reject(new Error('no project'));
const read = { catalog: (): Promise<Catalog> => Promise.resolve(catalog), project: noProject };

const post = (body: unknown, raw?: string): Request =>
  new Request('http://localhost/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: raw ?? JSON.stringify(body),
  });

async function rpc(method: string, params: object = {}, source = read): Promise<unknown> {
  const res = await mcpResponse(post({ jsonrpc: '2.0', id: 1, method, params }), source);
  const body: unknown = await res.json();
  return body;
}

const item = (list: unknown, i: number): unknown => (Array.isArray(list) ? list[i] : undefined);
const text = (reply: unknown): unknown => pick(item(pick(reply, 'result', 'content'), 0), 'text');

describe('the /mcp endpoint', () => {
  test('initialize answers with the tools capability and instructions', async () => {
    const known = await rpc('initialize', { protocolVersion: '2025-06-18' });
    expect(pick(known, 'result', 'protocolVersion')).toBe('2025-06-18');
    expect(pick(known, 'result', 'serverInfo', 'name')).toBe('soroe');
    expect(String(pick(known, 'result', 'instructions'))).toContain('**docs-list**');
    const unknown = await rpc('initialize', { protocolVersion: '1999-01-01' });
    expect(pick(unknown, 'result', 'protocolVersion')).toBe('2025-11-25');
    expect(await rpc('ping')).toEqual({ jsonrpc: '2.0', id: 1, result: {} });
  });

  test('tools/list names the docs tools as MCP does, with JSON schemas', async () => {
    const listed = await rpc('tools/list');
    const tools = pick(listed, 'result', 'tools');
    expect(Array.isArray(tools) ? tools.map((t) => pick(t, 'name')) : []).toEqual([
      'stories-preview',
      'stories-changed',
      'stories-find-by-component',
      'review-create',
      'test-run',
      'docs-list',
      'docs-show',
      'docs-show-story',
      'inspect-dom',
      'inspect-a11y-tree',
      'inspect-screenshot',
    ]);
    expect(pick(item(tools, 6), 'inputSchema', 'required')).toEqual(['id']);
    expect(String(pick(item(tools, 6), 'description'))).toContain('docs-show-story');
  });

  test('tools/call runs a tool; failures are tool errors', async () => {
    const shown = await rpc('tools/call', { name: 'docs-show', arguments: { id: 'card' } });
    expect(text(shown)).toContain('# Card');
    expect(pick(shown, 'result', 'isError')).toBeUndefined();
    const missing = await rpc('tools/call', { name: 'docs-show', arguments: { id: 'ui-card' } });
    expect(pick(missing, 'result', 'isError')).toBe(true);
    expect(text(missing)).toContain('docs-show {"id":"card"}');
    const bad = await rpc('tools/call', { name: 'docs-show', arguments: { id: 3 } });
    expect(text(bad)).toContain('- `id`: expected string, got 3');
    const long = await rpc('tools/call', {
      name: 'docs-show',
      arguments: { id: 'x'.repeat(1001) },
    });
    expect(text(long)).toBe(
      'Invalid arguments for docs-show:\n\n- `id`: it has 1001 characters, at most 1000 are allowed',
    );
    const wrong = await rpc('tools/call', {
      name: 'stories-preview',
      arguments: { stories: [{ storyId: 'card--basic' }, { storyId: 'card--basic', props: 'x' }] },
    });
    expect(text(wrong)).toContain('- `stories[1]');
    const broken = await rpc(
      'tools/call',
      { name: 'docs-list' },
      { catalog: () => Promise.reject(new Error('index failed')), project: noProject },
    );
    expect(text(broken)).toBe('Unexpected error: index failed');
    const nameless = await rpc('tools/call', { name: 'nope' });
    expect(pick(nameless, 'error', 'code')).toBe(-32_602);
  });

  test('JSON-RPC errors, notifications, batches and other methods', async () => {
    expect(pick(await rpc('resources/list'), 'error', 'code')).toBe(-32_601);
    const invalid = await mcpResponse(post({ jsonrpc: '2.0', id: 2 }), read);
    expect(pick(await invalid.json(), 'error', 'code')).toBe(-32_600);
    const odd = await mcpResponse(post({ jsonrpc: '2.0', id: {}, method: 'ping' }), read);
    expect(await odd.json()).toEqual({ jsonrpc: '2.0', id: null, result: {} });
    const none = await mcpResponse(post('hello'), read);
    expect(none.status).toBe(202);
    const parse = await mcpResponse(post(undefined, '{'), read);
    expect(parse.status).toBe(400);
    const note = await mcpResponse(
      post({ jsonrpc: '2.0', method: 'notifications/initialized' }),
      read,
    );
    expect(note.status).toBe(202);
    const batch = await mcpResponse(
      post([
        { jsonrpc: '2.0', method: 'notifications/initialized' },
        { jsonrpc: '2.0', id: 7, method: 'ping' },
      ]),
      read,
    );
    expect(await batch.json()).toEqual([{ jsonrpc: '2.0', id: 7, result: {} }]);
    const pings = Array.from({ length: 21 }, (_, id) => ({ jsonrpc: '2.0', id, method: 'ping' }));
    const most = await mcpResponse(post(pings.slice(1)), read);
    expect(await most.json()).toHaveLength(20);
    const tooMany = await mcpResponse(post(pings), read);
    expect(tooMany.status).toBe(400);
    expect(await tooMany.json()).toMatchObject({ id: null, error: { code: -32_600 } });
    const notes = await mcpResponse(post([{ jsonrpc: '2.0', method: 'x' }]), read);
    expect(notes.status).toBe(202);
    const get = await mcpResponse(new Request('http://localhost/mcp'), read);
    expect(get.status).toBe(405);
    const del = await mcpResponse(new Request('http://localhost/mcp', { method: 'DELETE' }), read);
    expect(del.status).toBe(204);
  });
});

test('the dev server serves /mcp with the catalog as it is', async () => {
  const server = await startDevServer({
    cwd: join(import.meta.dir, '../fixtures/manifest'),
    port: 0,
  });
  try {
    const res = await fetch(new URL('/mcp', server.url), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'docs-list', arguments: {} },
      }),
    });
    const body: unknown = await res.json();
    expect(text(body)).toContain('- Button (components-button): Clickable action');
    const stories = await fetch(new URL('/mcp', server.url), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: {
          name: 'stories-find-by-component',
          arguments: { componentPaths: ['src/Button.tsx'] },
        },
      }),
    });
    const found: unknown = await stories.json();
    expect(text(found)).toContain('`components-button--primary`');
  } finally {
    await server.close();
  }
});

test('ids that are not ASCII keep their props and stories', async () => {
  const root = await mkdtemp(join(tmpdir(), 'soroe-mcp-'));
  await Promise.all([
    Bun.write(
      join(root, 'soroe.config.ts'),
      "export default { renderer: 'react', stories: ['*.stories.tsx'] };",
    ),
    Bun.write(
      join(root, 'Button.tsx'),
      'export function Button({ label }: { label: string }) { return <button>{label}</button>; }',
    ),
    Bun.write(
      join(root, 'Button.stories.tsx'),
      `import { Button } from './Button';
export default { title: '部品/ボタン', component: Button };
export const Primary = { args: { label: '保存' } };`,
    ),
  ]);
  const server = await startDevServer({ cwd: root, port: 0 });
  try {
    const call = async (name: string, args: object): Promise<string> => {
      const res = await fetch(new URL('/mcp', server.url), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name, arguments: args },
        }),
      });
      return String(text(await res.json()));
    };
    const shown = await call('docs-show', { id: '部品-ボタン' });
    expect(shown).toContain('label: string;');
    expect(shown).toContain('Story ID: 部品-ボタン--primary');
    expect(await call('docs-show', { id: 'ボタン' })).toContain('{"id":"部品-ボタン"}');
    const file = await fetch(new URL('/services/core/docgen/部品-ボタン.json', server.url));
    expect(file.status).toBe(200);
  } finally {
    await server.close();
    await rm(root, { recursive: true, force: true });
  }
});
