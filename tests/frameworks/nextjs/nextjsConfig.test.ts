/**
 * The Next.js adapter and the project's `next.config`: reading it (every form it can have), what it
 * changes in the mocks and the image imports, and Styled JSX compiled by the project's Next.js.
 */
import { afterAll, afterEach, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PluginBuilder } from 'bun';

import { nextjs } from '../../../src/compile/frameworks/nextjs';
import getConfig, { setConfig } from '../../../src/compile/frameworks/nextjs/mocks/config';
import { addBasePath, normalizePath } from '../../../src/compile/frameworks/nextjs/mocks/link';
import { settings } from '../../../src/compile/frameworks/nextjs/mocks/settings';
import {
  callConfig,
  configEnv,
  nextConfig,
  nextSettings,
  setNextSettings,
} from '../../../src/compile/frameworks/nextjs/nextConfig';
import { imageFilter } from '../../../src/compile/frameworks/nextjs/plugin';
import { configLine } from '../../../src/compile/frameworks/nextjs/readConfig';
import {
  compileStyledJsx,
  setupStyledJsx,
  usesStyledJsx,
} from '../../../src/compile/frameworks/nextjs/styledJsx';
import { buildStatic } from '../../../src/server/build/static';

const dirs: string[] = [];
async function project(files: Record<string, string>, parent = tmpdir()): Promise<string> {
  const dir = await mkdtemp(join(parent, '.tmp-next-'));
  dirs.push(dir);
  await Promise.all(Object.entries(files).map(([name, text]) => Bun.write(join(dir, name), text)));
  return dir;
}
afterAll(async () => {
  await Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

const defaults = { ...settings };
afterEach(() => {
  Object.assign(settings, defaults);
});

describe('next.config', () => {
  test('an object, a function, a promise and a module that awaits', async () => {
    const forms = {
      'next.config.js': 'module.exports = { basePath: "/a" };',
      'next.config.mjs': 'export default (phase) => ({ basePath: "/" + phase });',
      'next.config.ts': 'export default async () => ({ basePath: "/now" as string });',
      'next.config.mts':
        'console.log("noise");\nawait Bun.sleep(1);\nexport default async () => { await Bun.sleep(1); return { basePath: "/later" }; };',
    };
    const read = async (name: string, text: string): Promise<unknown> =>
      nextConfig(await project({ [name]: text })).basePath;
    const values = await Promise.all(Object.entries(forms).map(([n, t]) => read(n, t)));
    expect(values).toEqual(['/a', '/phase-test', '/now', '/later']);
    const slow =
      'export default async () => { await Bun.sleep(1); return { basePath: "/slow" }; };';
    expect(await read('next.config.mjs', slow)).toBe('/slow');
    expect(nextConfig(await project({}))).toEqual({});
    const fn = await project({ 'c.mjs': 'export default async (phase) => ({ phase });' });
    expect(await configLine([join(fn, 'c.mjs'), 'phase-x'])).toBe('\n{"phase":"phase-x"}\n');
  });

  test('is read once, and its phase follows the command', async () => {
    const root = await project({ 'next.config.js': 'module.exports = (p) => ({ basePath: p });' });
    const env = process.env.NODE_ENV ?? 'test';
    process.env.NODE_ENV = 'production';
    const config: unknown = nextConfig(root);
    process.env.NODE_ENV = env;
    expect(config).toEqual({ basePath: 'phase-production-build' });
    expect(config).toBe(nextConfig(root));
    expect(callConfig({ default: undefined }, 'x')).toBeUndefined();
  });

  test('a config that fails is left out with a warning; a wrong nextConfigPath is an error', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    const error = spyOn(console, 'error').mockImplementation(() => undefined);
    const root = await project({
      'next.config.js': 'throw new Error("boom");',
      'conf/next.mjs': 'export default { env: { A: "1" } };',
    });
    expect(nextConfig(root)).toEqual({});
    const late = await project({
      'next.config.mjs': 'export default async () => { await 1; throw new Error("late"); };',
    });
    expect(nextConfig(late)).toEqual({});
    setNextSettings(root, { configPath: 'conf/next.mjs' });
    expect(nextSettings(root).configPath).toBe('conf/next.mjs');
    expect(nextConfig(root)).toEqual({ env: { A: '1' } });
    expect(() => nextjs({ root, nextConfigPath: 'nope.js' })).toThrow('nextConfigPath');
    warn.mockRestore();
    error.mockRestore();
  });

  test('a value of the wrong kind is left out, and named without what it says', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    const root = await project({
      'next.config.js':
        'module.exports = { basePath: ["sk-1"], trailingSlash: true, images: { disableStaticImages: "yes" } };',
    });
    expect(nextConfig(root)).toEqual({ trailingSlash: true, images: {} });
    const said = warn.mock.calls.join('\n');
    expect(said).toContain('next.config.js: basePath was ignored: expected a string');
    expect(said).toContain('images.disableStaticImages was ignored');
    expect(said).not.toContain('sk-1');
    warn.mockRestore();
  });

  test('`env` is inlined by `soroe build`', async () => {
    const root = await project({
      'next.config.js': 'module.exports = { env: { API: "https://x", N: 1, U: undefined } };',
    });
    expect(nextjs({ root }).define).toMatchObject({
      'process.env.API': '"https://x"',
      'process.env.N': '1',
    });
    expect(nextjs({ root }).define).not.toHaveProperty('process.env.U');
    expect(() => configEnv({ env: { NODE_ENV: 'x' } })).toThrow('not allowed');
    expect(configEnv({})).toEqual({});
  });
});

describe('what the config changes', () => {
  test('trailing slashes and basePath', () => {
    expect(normalizePath('/a/?q=1')).toBe('/a?q=1');
    settings.trailingSlash = true;
    expect(['/a', '/a/#x', '/', '/logo.png', 'https://x.y/a'].map((p) => normalizePath(p))).toEqual(
      ['/a/', '/a/#x', '/', '/logo.png', 'https://x.y/a'],
    );
    settings.basePath = '/docs';
    expect(addBasePath('/search')).toBe('/docs/search/');
    expect(addBasePath('https://x.y')).toBe('https://x.y');
    settings.skipTrailingSlashRedirect = true;
    expect(normalizePath('/a')).toBe('/a');
  });

  test('getConfig() has the public runtime config; setConfig() replaces it', () => {
    settings.publicRuntimeConfig = { theme: 'dark' };
    expect(getConfig()).toEqual({
      serverRuntimeConfig: {},
      publicRuntimeConfig: { theme: 'dark' },
    });
    const own = { serverRuntimeConfig: {}, publicRuntimeConfig: { theme: 'light' } };
    setConfig(own);
    expect(getConfig()).toBe(own);
  });

  test('which images become image objects', () => {
    expect(imageFilter('/p', {})('/p/a.png')).toBe(true);
    expect(imageFilter('/p', { images: { disableStaticImages: true } })('/p/a.png')).toBe(false);
    const some = imageFilter('/p', {}, { includeFiles: 'src/**', excludeFiles: ['**/*.svg'] });
    expect(['/p/src/a.png', '/p/src/a.svg', '/p/b.png'].map((f) => some(f))).toEqual([
      true,
      false,
      false,
    ]);
  });
});

/** Stands in for Next.js's compiler: writes down what it was asked. */
const SWC = `exports.loadBindings = async () => {};
exports.transform = async (source, options) => ({
  code: source + '// ' + options.jsc.parser.syntax + ' ' + (options.jsc.parser.tsx ?? options.jsc.parser.jsx),
});`;

describe('Styled JSX', () => {
  test('only files that use it are compiled', () => {
    expect(usesStyledJsx('<style jsx>{`a{}`}</style>')).toBe(true);
    expect(usesStyledJsx('<style global jsx>')).toBe(true);
    expect(usesStyledJsx("import css from 'styled-jsx/css';")).toBe(true);
    expect(usesStyledJsx('<style>{`a{}`}</style>; const jsx = 1;')).toBe(false);
  });

  test("goes through the project's Next.js", async () => {
    const root = await project({
      'node_modules/next/package.json': '{ "name": "next" }',
      'node_modules/next/dist/build/swc/index.js': SWC,
      'node_modules/next/node_modules/styled-jsx/package.json':
        '{ "name": "styled-jsx", "main": "index.js" }',
      'node_modules/next/node_modules/styled-jsx/index.js': '',
      'node_modules/lib/a.js': '<style jsx>',
      'src/a.tsx': '<style jsx>',
      'src/b.tsx': '<style>',
    });
    expect(await compileStyledJsx('x', '/a.tsx', root)).toBe('x// typescript true');
    expect(await compileStyledJsx('x', '/a.ts', root)).toBe('x// typescript false');
    expect(await compileStyledJsx('x', '/a.jsx', root)).toBe('x// ecmascript true');

    type Hook = (args: Record<string, string>) => unknown;
    const hooks: Hook[] = [];
    const add = (_: unknown, fn: Hook): void => {
      hooks.push(fn);
    };
    setupStyledJsx({ onResolve: add, onLoad: add } as unknown as PluginBuilder, root);
    const [resolve, load] = hooks;
    expect(resolve?.({ path: 'styled-jsx', importer: join(root, 'src/a.tsx') })).toEqual({
      // Resolving follows symlinks (the temporary folder is one on macOS)
      path: await realpath(join(root, 'node_modules/next/node_modules/styled-jsx/index.js')),
    });
    const inNext = join(root, 'node_modules/next/x.js');
    expect(resolve?.({ path: 'styled-jsx', importer: inNext })).toBeUndefined();
    expect(await load?.({ path: join(root, 'src/a.tsx') })).toEqual({
      contents: '<style jsx>// typescript true',
      loader: 'jsx',
    });
    expect(await load?.({ path: join(root, 'src/b.tsx') })).toBeUndefined();
    expect(await load?.({ path: join(root, 'node_modules/lib/a.js') })).toBeUndefined();
  });

  test('without Next.js, or without its compiler, the message says so', async () => {
    await expect(compileStyledJsx('x', '/a.tsx', await project({}))).rejects.toThrow(
      'install "next"',
    );
    const old = await project({
      'node_modules/next/package.json': '{ "name": "next" }',
      'node_modules/next/dist/build/swc/index.js': 'module.exports = { default: {} };',
    });
    await expect(compileStyledJsx('x', '/a.tsx', old)).rejects.toThrow('no SWC compiler');
  });
});

test('soroe build uses next.config', async () => {
  const root = await project(
    {
      'next.config.mjs':
        "export default { basePath: '/docs', publicRuntimeConfig: { tone: 'from-runtime' }, sassOptions: { additionalData: '$c: #123456;' }, images: { disableStaticImages: true } };",
      'soroe.config.ts':
        "import { nextjs } from '../../../src/compile/frameworks/nextjs';\nexport default { ...nextjs({ root: import.meta.dir }) };",
      'bunfig.toml':
        '[serve.static]\nplugins = ["../../../src/compile/frameworks/nextjs/plugin.ts"]\n',
      'src/a.scss': '.a { .b { color: $c } }',
      'src/A.stories.tsx':
        "import getConfig from 'next/config';\nimport Form from 'next/form';\nimport './a.scss';\nexport default { title: 'A' };\nexport const One = () => <Form action=\"/x\">{String(getConfig())}</Form>;\n",
    },
    join(import.meta.dir, '../../../examples/nextjs'),
  );
  const outDir = join(root, 'out');
  const res = await buildStatic({ cwd: root, outDir, quiet: true });
  const texts = await Promise.all(res.files.map((f) => Bun.file(join(outDir, f)).text()));
  const all = texts.join('\n');
  expect(all).toContain('from-runtime');
  expect(all).toMatch(/basePath:\s*"\/docs"/u);
  expect(all).toContain('.a .b{color:#123456}');
});
