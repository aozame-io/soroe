/**
 * `next/font/google` at bundling time: reading the calls, the stylesheet URL (with and without the
 * project's Next.js), fetching the CSS, and a build that has it inside. No test uses the network.
 */
import { afterAll, afterEach, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { STORIES_ENV } from '../../../src/compile/bundler/devBunfig';
import {
  familyOf,
  googleFontCalls,
  googleFontImports,
  stylesheetModule,
  stylesheetUrl,
} from '../../../src/compile/frameworks/nextjs/googleFonts';
import { buildStatic } from '../../../src/server/build/static';

const MOCKS = 'NEXT_FONT_GOOGLE_MOCKED_RESPONSES';
const LINKS = 'SOROE_GOOGLE_FONTS';

const dirs: string[] = [];
async function project(files: Record<string, string>, parent = tmpdir()): Promise<string> {
  const dir = await mkdtemp(join(parent, '.tmp-font-'));
  dirs.push(dir);
  await Promise.all(Object.entries(files).map(([name, text]) => Bun.write(join(dir, name), text)));
  return dir;
}
afterAll(async () => {
  await Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true })));
});
afterEach(() => {
  [MOCKS, LINKS, STORIES_ENV].forEach((name) => {
    Reflect.deleteProperty(process.env, name);
  });
});

describe('reading the source', () => {
  test('imports, with their local names', () => {
    const src =
      "import { Inter, Roboto_Mono as Mono, type Options } from 'next/font/google';\nimport { Lora } from 'elsewhere';";
    expect(googleFontImports(src)).toEqual([
      { font: 'Inter', local: 'Inter' },
      { font: 'Roboto_Mono', local: 'Mono' },
    ]);
    expect(familyOf('Roboto_Mono')).toBe('Roboto Mono');
  });

  test('calls: literal options are read, others are undefined, comments are not calls', () => {
    const src = `
// const old = Inter({ weight: '100' });
const a = Inter({
  weight: ["400", '700'], // it's bold
  preload: false,
});
export const b: Font = Inter();
const c = Inter({ weight: WEIGHT });
const d = Inter(options), e = Interval({ weight: '1' });
const f = Inter('x');`;
    expect(googleFontCalls(src, 'Inter')).toEqual([
      { weight: ['400', '700'], preload: false },
      {},
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe('the stylesheet URL', () => {
  test("comes from the project's Next.js when it has one", async () => {
    const google = 'node_modules/next/dist/compiled/@next/font/dist/google';
    const root = await project({
      'node_modules/next/package.json': '{ "name": "next", "version": "0.0.0" }',
      [`${google}/validate-google-font-function-call.js`]:
        'exports.validateGoogleFontFunctionCall = (font, o) => { if (o.weight === "1") throw new Error("Unknown weight `1`"); return { fontFamily: font.replace("_", " "), weights: ["variable"], styles: ["normal"], display: "swap", selectedVariableAxes: o.axes }; };',
      [`${google}/get-font-axes.js`]:
        'exports.getFontAxes = (family, weights, styles, axes) => [family, weights, styles, axes].join();',
      [`${google}/get-google-fonts-url.js`]:
        'exports.getGoogleFontsUrl = (...args) => "url:" + args.join("|");',
    });
    expect(await stylesheetUrl(root, 'Roboto_Flex', { axes: ['GRAD'] })).toBe(
      'url:Roboto Flex|Roboto Flex,variable,normal,GRAD|swap',
    );
    const refused = await stylesheetUrl(root, 'Inter', { weight: '1' }).catch(String);
    expect(refused).toContain('Unknown weight `1`');
  });

  test('is made from the options without one, or with one whose files moved', async () => {
    const url = 'https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400&display=swap';
    expect(await stylesheetUrl(await project({}), 'Roboto_Mono', { weight: '400' })).toBe(url);
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    const moved = await project({ 'node_modules/next/package.json': '{ "name": "next" }' });
    expect(await stylesheetUrl(moved, 'Roboto_Mono', { weight: '400' })).toBe(url);
    expect(warn.mock.calls.flat().join('\n')).toContain('font data');
    warn.mockRestore();
  });
});

describe('fetching the CSS', () => {
  const url = 'https://fonts.googleapis.com/css2?family=Inter&display=swap';

  /** Answers `fetch` with `responses` in turn, the last one from then on. */
  function answer(...responses: (() => Response)[]): { calls: RequestInit[]; restore: () => void } {
    const calls: RequestInit[] = [];
    const fake = (_: unknown, init: RequestInit = {}): Promise<Response> => {
      const response = responses[Math.min(calls.length, responses.length - 1)];
      calls.push(init);
      if (response === undefined) throw new Error('no response');
      return Promise.resolve(response());
    };
    const spy = spyOn(globalThis, 'fetch').mockImplementation(fake as typeof fetch);
    return { calls, restore: () => spy.mockRestore() };
  }

  test('tries again after a failure, and asks as a browser that reads woff2', async () => {
    const google = answer(
      () => new Response('', { status: 503 }),
      () => new Response('@font-face {}'),
    );
    expect(await stylesheetModule(await project({}), url)).toBe('export default "@font-face {}";');
    expect(google.calls).toHaveLength(2);
    expect(new Headers(google.calls[0]?.headers).get('User-Agent')).toContain('Chrome/');
    google.restore();
  });

  test('a build fails without it; the dev server warns and leaves the font to the page', async () => {
    const google = answer(() => new Response('', { status: 500 }));
    const root = await project({});
    const failure = await stylesheetModule(root, url).catch(String);
    expect(failure).toContain(`cannot fetch ${url} from Google Fonts (status 500)`);
    expect(failure).toContain('SOROE_GOOGLE_FONTS=off');
    expect(google.calls).toHaveLength(4);
    process.env[STORIES_ENV] = '{}';
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(await stylesheetModule(root, url)).toBe('export default undefined;');
    expect(warn.mock.calls.flat().join('\n')).toContain('status 500');
    warn.mockRestore();
    google.restore();
  });
});

describe('a build', () => {
  const files = {
    'soroe.config.ts':
      "import { nextjs } from '../../../src/compile/frameworks/nextjs';\nexport default { ...nextjs({ root: import.meta.dir }) };",
    'bunfig.toml':
      '[serve.static]\nplugins = ["../../../src/compile/frameworks/nextjs/plugin.ts"]\n',
    'css.js': `module.exports = { 'https://fonts.googleapis.com/css2?family=Inter:wght@400&display=swap': '@font-face{font-family:Inter;src:url(https://fonts.gstatic.com/inter.woff2)}' };`,
    'src/font.ts':
      "import { Inter } from 'next/font/google';\nexport const inter = Inter({ weight: '400' });\nconst weight = '700';\nexport const bold = Inter({ weight });",
    'src/A.stories.tsx':
      "import { Inter } from 'next/font/google';\nimport { bold, inter } from './font';\nconst same = Inter({ weight: '400' });\nexport default { title: 'A' };\nexport const One = () => <p className={inter.className + bold.className + same.className}>A</p>;\n",
  };
  async function build(root: string): Promise<string> {
    const outDir = join(root, 'out');
    const res = await buildStatic({ cwd: root, outDir, quiet: true });
    const texts = await Promise.all(res.files.map((f) => Bun.file(join(outDir, f)).text()));
    return texts.join('\n');
  }
  const example = join(import.meta.dir, '../../../examples/nextjs');

  test('has the CSS inside, once; options that are not literals are reported', async () => {
    process.env[MOCKS] = './css.js';
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    const all = await build(await project(files, example));
    expect(all.split('https://fonts.gstatic.com/inter.woff2')).toHaveLength(2);
    expect(warn.mock.calls.flat().join('\n')).toContain('the options of Inter() are not literal');
    warn.mockRestore();
  });

  test('fails on a font it cannot get, unless Google Fonts are off', async () => {
    const root = await project({ ...files, 'css.js': 'module.exports = {};' }, example);
    process.env[MOCKS] = './css.js';
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(await build(root).catch(String)).toContain('Missing mocked response');
    warn.mockRestore();
    process.env[LINKS] = 'off';
    expect(await build(root)).not.toContain('gstatic');
  });
});
