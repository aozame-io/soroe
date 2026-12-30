import { describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  hasEditor,
  NO_EDITOR,
  OPEN_IN_EDITOR_ENDPOINT,
  openInEditorHandler,
  type EditorLookup,
} from '../../src/server/dev/openInEditor';

const ROOT = join(import.meta.dir, '../..');
const ENDPOINT = `http://localhost:6006${OPEN_IN_EDITOR_ENDPOINT}`;

const WITH_EDITOR: EditorLookup = { env: { EDITOR: 'code' }, which: () => null };
const NOTHING: EditorLookup = { env: {}, which: () => null };

function setup(fail = false, lookup = WITH_EDITOR) {
  const opened: [string, unknown][] = [];
  const handler = openInEditorHandler(
    () => ROOT,
    (path, options) => {
      if (fail) throw new Error('no editor');
      opened.push([path, options]);
    },
    lookup,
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

  test('says so when there is no editor to open (Bun would do nothing)', async () => {
    const { opened, handler } = setup(false, NOTHING);
    const res = await handler(post({ file: 'package.json' }));
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: NO_EDITOR });
    expect(opened).toEqual([]);
  });

  test('finds an editor in $VISUAL / $EDITOR, bunfig.toml or on the PATH', async () => {
    expect(await hasEditor(ROOT, { env: { VISUAL: 'zed' }, which: () => null })).toBe(true);
    expect(await hasEditor(ROOT, NOTHING)).toBe(false);
    expect(
      await hasEditor(ROOT, { env: {}, which: (b) => (b === 'cursor' ? '/bin/cursor' : null) }),
    ).toBe(true);
    const dir = await mkdtemp(join(tmpdir(), 'soroe-editor-'));
    await writeFile(join(dir, 'bunfig.toml'), '[debug]\neditor = "subl"\n');
    expect(await hasEditor(dir, NOTHING)).toBe(true);
    await writeFile(join(dir, 'bunfig.toml'), 'not = [toml');
    expect(await hasEditor(dir, NOTHING)).toBe(false);
  });

  test('looks at this machine when it is not told where', async () => {
    const { EDITOR, VISUAL } = process.env;
    const which = spyOn(Bun, 'which').mockImplementation((bin) =>
      bin === 'subl' ? '/subl' : null,
    );
    try {
      Object.assign(process.env, { EDITOR: '', VISUAL: '' });
      expect(await hasEditor(ROOT)).toBe(true);
    } finally {
      which.mockRestore();
      Object.assign(process.env, { EDITOR: EDITOR ?? '', VISUAL: VISUAL ?? '' });
    }
  });

  test('leaves out a line that is none, and refuses a file that is no path', async () => {
    const { opened, handler } = setup();
    await handler(post({ file: 'package.json', line: -1, column: 2 }));
    expect(opened).toEqual([[join(ROOT, 'package.json'), { column: 2 }]]);
    const refused = await handler(post({ file: 'x'.repeat(5000) }));
    expect(refused.status).toBe(400);
  });

  test('reports an editor that fails to start', async () => {
    const res = await setup(true).handler(post({ file: 'package.json' }));
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: 'no editor' });
  });
});
