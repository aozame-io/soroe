import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { OPEN_IN_EDITOR_ENDPOINT, openInEditorHandler } from '../src/openInEditor';

const ROOT = join(import.meta.dir, '..');
const ENDPOINT = `http://localhost:6006${OPEN_IN_EDITOR_ENDPOINT}`;

function setup(fail = false) {
  const opened: [string, unknown][] = [];
  const handler = openInEditorHandler(
    () => ROOT,
    (path, options) => {
      if (fail) throw new Error('no editor');
      opened.push([path, options]);
    },
  );
  return { opened, handler };
}

const post = (body: unknown, headers: Record<string, string> = {}): Request =>
  new Request(ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

describe('open in editor endpoint', () => {
  test('opens a project file at a line and column', async () => {
    const { opened, handler } = setup();
    const res = await handler(post({ file: './package.json', line: 2, column: 3 }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ file: './package.json', line: 2, column: 3, error: null });
    expect(opened).toEqual([[join(ROOT, 'package.json'), { line: 2, column: 3 }]]);
    await handler(post({ file: 'package.json', line: -1 }, { origin: 'http://localhost:6006' }));
    expect(opened.at(-1)).toEqual([join(ROOT, 'package.json'), {}]);
  });

  test('refuses other methods, cross-site requests, bad bodies and files outside', async () => {
    const { opened, handler } = setup();
    const status = async (req: Request): Promise<number> => {
      const res = await handler(req);
      return res.status;
    };
    expect(await status(new Request(ENDPOINT))).toBe(405);
    expect(
      await status(
        new Request(ENDPOINT, {
          method: 'POST',
          body: '{"file":"package.json"}',
          headers: { 'content-type': 'text/plain' },
        }),
      ),
    ).toBe(403);
    expect(await status(post({ file: 'package.json' }, { origin: 'https://evil.example' }))).toBe(
      403,
    );
    expect(await status(post('not json'))).toBe(400);
    expect(await status(post({ file: '' }))).toBe(400);
    expect(await status(post({ file: '../../etc/passwd' }))).toBe(403);
    expect(await status(post({ file: '/etc/passwd' }))).toBe(403);
    expect(await status(post({ file: 'nope.ts' }))).toBe(404);
    expect(opened).toEqual([]);
  });

  test('reports an editor that fails to start', async () => {
    const res = await setup(true).handler(post({ file: 'package.json' }));
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: 'no editor' });
  });
});
