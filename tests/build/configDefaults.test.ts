/**
 * What `loadConfig` fills in when the config leaves it out: defaults, the renderer guessed from
 * package.json, the manager file it finds, and the shapes of `tags` / `stories` it accepts.
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { toStoriesEntries } from '../../src/compile/indexer/storiesSpec';
import { loadConfig } from '../../src/server/config/config';
import { toUserConfig } from '../../src/server/config/userConfig';

const made: string[] = [];
afterAll(async () => {
  await Promise.all(made.map((d) => rm(d, { recursive: true, force: true })));
});

/** An empty project with the given files. */
async function project(files: Record<string, string> = {}): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'soroe-defaults-'));
  made.push(dir);
  await Promise.all(Object.entries(files).map(([path, body]) => Bun.write(join(dir, path), body)));
  return dir;
}

/** The renderer `loadConfig` settles on for a project with these files. */
async function rendererOf(files: Record<string, string>, renderer?: string): Promise<string> {
  const config = await loadConfig(await project(files), renderer === undefined ? {} : { renderer });
  return config.renderer;
}

const pkg = (deps: Record<string, string>, devDeps: Record<string, string> = {}) =>
  JSON.stringify({ name: 'app', dependencies: deps, devDependencies: devDeps });

describe('defaults', () => {
  test('a project with no config gets Storybook-like defaults', async () => {
    const dir = await project();
    const config = await loadConfig(dir);
    expect(config.configFile).toBeUndefined();
    expect(config.title).toBe('Soroe');
    expect(config.port).toBe(6006);
    expect(config.managerMode).toBe('light');
    expect(config.outDir).toBe(join(dir, 'catalog-static'));
    expect(config.docsDefaultName).toBe('Docs');
    expect(config.stories).toEqual([
      'src/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}',
      'stories/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}',
    ]);
    expect(config.preview).toBeUndefined();
    expect(config.manager).toBeUndefined();
    expect(config.tags).toEqual({});
  });
});

describe('renderer detection from package.json', () => {
  test('no package.json, or one that is not an object, means vanilla', async () => {
    expect(await rendererOf({})).toBe('vanilla');
    expect(await rendererOf({ 'package.json': '[]' })).toBe('vanilla');
    expect(await rendererOf({ 'package.json': pkg({}) })).toBe('vanilla');
  });

  test.each([
    ['react', { react: '1', 'react-dom': '1' }],
    ['preact', { preact: '1' }],
    ['vue', { vue: '1' }],
    ['svelte', { svelte: '1' }],
    ['lit', { lit: '1' }],
    ['hono', { hono: '1' }],
  ] as const)('%s', async (renderer, deps) => {
    expect(await rendererOf({ 'package.json': pkg(deps) })).toBe(renderer);
  });

  test('devDependencies count too, and the first match wins (React over preact/compat)', async () => {
    expect(await rendererOf({ 'package.json': pkg({}, { vue: '1' }) })).toBe('vue');
    const both = pkg({ preact: '1', react: '1' }, { 'react-dom': '1' });
    expect(await rendererOf({ 'package.json': both })).toBe('react');
    // react without react-dom is not React yet
    expect(await rendererOf({ 'package.json': pkg({ react: '1', lit: '1' }) })).toBe('lit');
  });

  test('the config wins over detection', async () => {
    expect(await rendererOf({ 'package.json': pkg({ vue: '1' }) }, 'vanilla')).toBe('vanilla');
  });
});

describe('manager file', () => {
  test.each(['.soroe/manager.ts', '.soroe/manager.tsx', '.soroe/manager.js', 'catalog.manager.ts'])(
    'finds %s',
    async (file) => {
      const dir = await project({ [file]: 'export {};' });
      const config = await loadConfig(dir);
      expect(config.manager).toBe(join(dir, file));
    },
  );
});

describe('config `tags`', () => {
  const toTagsOptions = (tags: unknown) => toUserConfig({ tags }).tags;

  test('keeps the known options of each tag', () => {
    expect(
      toTagsOptions({
        experimental: {
          defaultFilterSelection: 'exclude',
          hideFromSidebar: true,
          hideFromAutodocs: false,
          hideFromFilterPanel: true,
        },
        beta: { defaultFilterSelection: 'include' },
      }),
    ).toEqual({
      experimental: {
        defaultFilterSelection: 'exclude',
        hideFromSidebar: true,
        hideFromAutodocs: false,
        hideFromFilterPanel: true,
      },
      beta: {
        defaultFilterSelection: 'include',
        hideFromSidebar: undefined,
        hideFromAutodocs: undefined,
        hideFromFilterPanel: undefined,
      },
    });
  });

  test('drops values of the wrong type instead of trusting them', () => {
    expect(toTagsOptions(undefined)).toBeUndefined();
    expect(toTagsOptions(['a'])).toBeUndefined();
    expect(
      toTagsOptions({
        a: 'not an object',
        b: { defaultFilterSelection: 'maybe', hideFromSidebar: 'yes', hideFromAutodocs: 1 },
      }),
    ).toEqual({
      b: {
        defaultFilterSelection: undefined,
        hideFromSidebar: undefined,
        hideFromAutodocs: undefined,
        hideFromFilterPanel: undefined,
      },
    });
  });
});

describe('toStoriesEntries (config `stories`)', () => {
  test('keeps globs and specifier objects, drops the rest', () => {
    expect(toStoriesEntries(undefined)).toBeUndefined();
    expect(toStoriesEntries('src/**/*.stories.ts')).toBeUndefined();
    expect(
      toStoriesEntries([
        'src/**/*.stories.ts',
        { directory: './lib', files: '*.stories.tsx', titlePrefix: 'Lib' },
        { directory: './bare' },
        { files: '*.stories.ts' },
        { directory: 1 },
        42,
        null,
      ]),
    ).toEqual([
      'src/**/*.stories.ts',
      { directory: './lib', files: '*.stories.tsx', titlePrefix: 'Lib' },
      { directory: './bare', files: undefined, titlePrefix: undefined },
    ]);
  });
});
