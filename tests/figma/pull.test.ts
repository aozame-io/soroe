/** `soroe figma pull`: frames named by stories are saved into a static folder; the token stays out. */
import { afterEach, beforeEach, expect, test } from 'bun:test';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { framesIn, isPlainSvg, pullFrames, type Fetch } from '../../src/figma/frames';
import { pull, runPull } from '../../src/figma/pull';

const TOKEN = 'figd_secret-token';
const SVG = (name: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg"><title>${name}</title></svg>`;

type Call = { url: string; token: string | undefined };

/** Figma's two hosts: the API gives signed addresses, the other one the files. */
function figma(o: { status?: number; missing?: string[]; body?: (id: string) => string } = {}): {
  fetch: Fetch;
  calls: Call[];
} {
  const calls: Call[] = [];
  const fetcher: Fetch = async (url, init) => {
    const headers = new Headers(init?.headers);
    calls.push({ url, token: headers.get('x-figma-token') ?? undefined });
    const at = new URL(url);
    if (at.hostname === 'files.example') {
      const id = at.searchParams.get('id') ?? '';
      return new Response(o.body?.(id) ?? SVG(id));
    }
    if (o.status !== undefined)
      return Response.json({ err: 'no' }, { status: o.status, headers: { 'retry-after': '30' } });
    const key = at.pathname.split('/').at(-1) ?? '';
    const ids = (at.searchParams.get('ids') ?? '').split(',');
    const images = Object.fromEntries(
      ids.map((id) => [
        id,
        o.missing?.includes(id) === true
          ? null
          : `https://files.example/x?id=${encodeURIComponent(`${key}/${id}`)}`,
      ]),
    );
    return Response.json({ err: null, images });
  };
  return { fetch: fetcher, calls };
}

let dir = '';
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-figma-'));
  await Bun.write(
    join(dir, 'src/Button.stories.ts'),
    `export default { parameters: { design: { type: 'figma', url: 'https://www.figma.com/design/KeyA/Buttons?node-id=1-2&t=abc' } } };
export const One = {};
export const Two = { parameters: { design: [
  { type: 'figspec', url: "https://www.figma.com/design/KeyA/Buttons?node-id=3-4" },
  { type: 'figma', url: \`https://figma.com/file/KeyB/Other?node-id=I5-6%3B7-8\` },
  { type: 'figma', url: 'https://www.figma.com/design/KeyA/Buttons' },
  { type: 'link', url: 'https://example.com/design/KeyC/x?node-id=9-9' },
] } };
`,
  );
  await Bun.write(join(dir, 'soroe.config.ts'), `export default { renderer: 'vanilla' };\n`);
});
afterEach(() => rm(dir, { recursive: true, force: true }));

const filesIn = async (folder: string): Promise<string[]> => {
  const all = await readdir(folder, { recursive: true, withFileTypes: true });
  return all
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name).slice(folder.length + 1))
    .toSorted();
};

test('frames with a node-id are found once each; other addresses are not', () => {
  const frames = framesIn([
    'a https://www.figma.com/design/K/x?node-id=1-2 b "https://www.figma.com/design/K/y?t=1&amp;node-id=1-2"',
    '(https://www.figma.com/design/K/branch/Br/x?node-id=0-1) https://www.figma.com/design/K/x',
    'https://figma.com.evil.example/design/K/x?node-id=5-5 http://www.figma.com/design/K/x?node-id=6-6',
  ]);
  expect(frames).toEqual([
    { fileKey: 'Br', nodeId: '0:1', file: 'Br/0-1.svg' },
    { fileKey: 'K', nodeId: '1:2', file: 'K/1-2.svg' },
  ]);
});

test('the frames are saved into public/, one request per Figma file, and the token is in no file', async () => {
  const { fetch: fetcher, calls } = figma();
  const now = (): Date => new Date('2026-12-23T10:00:00Z');
  const result = await pull({ cwd: dir, token: TOKEN, fetch: fetcher, now });
  const folder = join(dir, 'public/soroe-figma');
  expect(result).toEqual({
    folder,
    saved: ['KeyA/1-2.svg', 'KeyA/3-4.svg', 'KeyB/I5-6-7-8.svg'],
    kept: [],
    problems: [],
  });
  expect(await filesIn(folder)).toEqual([
    'KeyA/1-2.svg',
    'KeyA/3-4.svg',
    'KeyB/I5-6-7-8.svg',
    'frames.json',
  ]);
  expect(await Bun.file(join(folder, 'KeyB/I5-6-7-8.svg')).text()).toBe(SVG('KeyB/I5:6;7:8'));
  expect(await Bun.file(join(folder, 'frames.json')).json()).toEqual({
    frames: {
      'KeyA/1-2.svg': { pulledAt: '2026-12-23T10:00:00.000Z' },
      'KeyA/3-4.svg': { pulledAt: '2026-12-23T10:00:00.000Z' },
      'KeyB/I5-6-7-8.svg': { pulledAt: '2026-12-23T10:00:00.000Z' },
    },
  });
  // The token goes to api.figma.com only, and never into what is written
  const api = calls.filter((call) => call.url.startsWith('https://api.figma.com/v1/images/'));
  expect(api.map((call) => call.url).toSorted()).toEqual([
    'https://api.figma.com/v1/images/KeyA?ids=1%3A2%2C3%3A4&format=svg',
    'https://api.figma.com/v1/images/KeyB?ids=I5%3A6%3B7%3A8&format=svg',
  ]);
  // Only those calls carry it
  expect(calls.filter((call) => call.token !== undefined)).toEqual(api);
  expect(api.map((call) => call.token)).toEqual([TOKEN, TOKEN]);
  const names = await filesIn(folder);
  const written = await Promise.all(names.map((file) => Bun.file(join(folder, file)).text()));
  expect(written.join('\n')).not.toContain(TOKEN);
});

test('a frame Figma cannot give keeps the one saved before; one no story names is removed', async () => {
  const first = (): Date => new Date('2026-12-01T00:00:00Z');
  await pull({ cwd: dir, token: TOKEN, fetch: figma().fetch, now: first });
  const folder = join(dir, 'public/soroe-figma');
  await Bun.write(join(folder, 'Old/9-9.svg'), SVG('old'));
  await Bun.write(join(folder, 'KeyA/note.txt'), 'mine');

  const again = figma({ missing: ['3:4'], body: (id) => SVG(`${id} v2`) });
  const result = await pull({ cwd: dir, token: TOKEN, fetch: again.fetch });
  expect(result.saved).toEqual(['KeyA/1-2.svg', 'KeyB/I5-6-7-8.svg']);
  expect(result.kept).toEqual(['KeyA/3-4.svg']);
  expect(result.problems).toEqual([
    'KeyA node 3:4: Figma could not render it (is the node-id of a frame of this file?)',
  ]);
  expect(await filesIn(folder)).toEqual([
    'KeyA/1-2.svg',
    'KeyA/3-4.svg',
    'KeyA/note.txt',
    'KeyB/I5-6-7-8.svg',
    'frames.json',
  ]);
  expect(await Bun.file(join(folder, 'KeyA/3-4.svg')).text()).toBe(SVG('KeyA/3:4'));
  expect(await Bun.file(join(folder, 'KeyA/1-2.svg')).text()).toBe(SVG('KeyA/1:2 v2'));
  const list = (await Bun.file(join(folder, 'frames.json')).json()) as {
    frames: Record<string, { pulledAt: string }>;
  };
  expect(list.frames['KeyA/3-4.svg']).toEqual({ pulledAt: '2026-12-01T00:00:00.000Z' });
  expect(await runPull({ cwd: dir, token: TOKEN, fetch: again.fetch })).toBe(false);
});

test('when no story names a frame any more, the frames saved before go', async () => {
  await pull({ cwd: dir, token: TOKEN, fetch: figma().fetch });
  const folder = join(dir, 'public/soroe-figma');
  await Bun.write(join(folder, 'KeyA/note.txt'), 'mine');
  await Bun.write(join(dir, 'src/Button.stories.ts'), 'export default {};\nexport const A = {};\n');
  await pull({ cwd: dir, token: TOKEN, fetch: figma().fetch });
  expect(await filesIn(folder)).toEqual(['KeyA/note.txt', 'frames.json']);
  expect(await Bun.file(join(folder, 'frames.json')).json()).toEqual({ frames: {} });
});

test('where nothing was saved before, no folder is made for nothing', async () => {
  await Bun.write(join(dir, 'src/Button.stories.ts'), 'export default {};\nexport const A = {};\n');
  await pull({ cwd: dir, token: TOKEN, fetch: figma().fetch });
  expect(await readdir(dir)).not.toContain('public');
});

test('refusals say what to do, and never the token', async () => {
  const frames = framesIn(['https://www.figma.com/design/K/x?node-id=1-2']);
  const told = async (status: number): Promise<string[]> => {
    const { problems } = await pullFrames(frames, TOKEN, figma({ status }).fetch);
    return problems;
  };
  expect(await told(403)).toEqual([
    'Figma file K: the token is invalid, expired, or may not read this file (403)',
  ]);
  expect(await told(404)).toEqual(['Figma file K: no such file, or the token cannot see it (404)']);
  expect(await told(429)).toEqual([
    "Figma file K: Figma's rate limit is reached (429): try again in 30 s",
  ]);
  expect(await told(500)).toEqual(['Figma file K: Figma answered 500']);
  const script = figma({ body: () => '<svg><script>alert(1)</script></svg>' });
  const refused = await pullFrames(frames, TOKEN, script.fetch);
  expect(refused.problems).toEqual([
    'K node 1:2: the answer is not a plain SVG, so it is not saved',
  ]);
});

test('only a plain SVG is saved', () => {
  expect(isPlainSvg('<?xml version="1.0"?>\n<svg width="1"><path d="M0 0"/></svg>')).toBe(true);
  expect(isPlainSvg('<svg><a href="https://example.com">x</a></svg>')).toBe(true);
  [
    '<html><svg></svg></html>',
    '<svg><SCRIPT>1</SCRIPT></svg>',
    '<svg onload="x()"></svg>',
    '<svg><a href="javascript:x()">x</a></svg>',
    '<svg><foreignObject><p>x</p></foreignObject></svg>',
    '{"err":"x"}',
  ].forEach((bad) => {
    expect(isPlainSvg(bad)).toBe(false);
  });
});

test('without a token, without frames, with -o, and with no static folder at the root', async () => {
  const { fetch: fetcher, calls } = figma();
  await expect(pull({ cwd: dir, token: undefined, fetch: fetcher })).rejects.toThrow(
    'Set FIGMA_ACCESS_TOKEN',
  );
  await expect(pull({ cwd: dir, token: '', fetch: fetcher })).rejects.toThrow('FIGMA_ACCESS_TOKEN');
  expect(calls).toEqual([]);

  const other = await pull({ cwd: dir, token: TOKEN, fetch: fetcher, out: 'assets' });
  expect(other.folder).toBe(join(dir, 'assets/soroe-figma'));
  expect(await Bun.file(join(dir, 'assets/soroe-figma/KeyA/1-2.svg')).exists()).toBe(true);

  await Bun.write(
    join(dir, 'soroe.config.ts'),
    `export default { renderer: 'vanilla', staticDirs: [{ from: './assets', to: '/files' }] };\n`,
  );
  await expect(pull({ cwd: dir, token: TOKEN, fetch: fetcher })).rejects.toThrow(
    'No folder of `staticDirs` is served at the root',
  );
  await Bun.write(join(dir, 'static/robots.txt'), '');
  await Bun.write(
    join(dir, 'soroe.config.ts'),
    `export default { renderer: 'vanilla', staticDirs: [{ from: './assets', to: '/files' }, './static'] };\n`,
  );
  const inStatic = await pull({ cwd: dir, token: TOKEN, fetch: fetcher });
  expect(inStatic.folder).toBe(join(dir, 'static/soroe-figma'));

  await Bun.write(join(dir, 'src/Button.stories.ts'), 'export default {};\nexport const A = {};\n');
  const before = calls.length;
  expect(await pull({ cwd: dir, token: TOKEN, fetch: fetcher })).toMatchObject({ saved: [] });
  expect(calls.length).toBe(before);
  expect(await runPull({ cwd: dir, token: TOKEN, fetch: fetcher })).toBe(true);
});
