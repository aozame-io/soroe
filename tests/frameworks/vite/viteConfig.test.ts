/** What `soroe` takes from a project's Vite config (src/compile/vite/project.ts). */
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdir, symlink } from 'node:fs/promises';
import { join } from 'node:path';

import { refreshVite, viteBundling, withVite } from '../../../src/compile/vite';
import { loadConfig } from '../../../src/server/config/config';
import { ownPath } from '../../../src/shared/ownPaths';
import { outside, project, removeProjects } from '../../support/styleProject';
import { openVite, readProject, SOROE_CONFIG } from '../../support/viteProjects';

afterAll(removeProjects);

const env = (define: Record<string, string>): unknown =>
  JSON.parse(define['import.meta.env'] ?? 'null');

describe('finding the config', () => {
  test('there is none, it is turned off, or it is elsewhere', async () => {
    const none = await readProject({});
    expect(none.vite).toBeUndefined();
    const { plugins } = await viteBundling(none);
    expect(plugins).toEqual([]);
    await refreshVite(none, []);

    const vite = 'throw new Error("not to be read")';
    const off = await readProject({
      'vite.config.ts': vite,
      'soroe.config.ts': 'export default { viteConfigPath: false };',
    });
    expect(off.vite).toBeUndefined();

    const elsewhere = await readProject({
      'vite.config.ts': vite,
      'config/web.ts': 'export default { define: { __A__: "1" }, root: ".." };',
      // As Storybook's builder option
      'soroe.config.ts': `export default {
        framework: { name: '@storybook/html-vite', options: { builder: { viteConfigPath: 'config/web.ts' } } },
      };`,
    });
    expect(elsewhere.vite?.root).toBe(elsewhere.root);
    expect(elsewhere.define['__A__']).toBe('1');

    const missing = await project({
      'soroe.config.ts': "export default { viteConfigPath: 'no.ts' };",
    });
    await expect(loadConfig(missing)).rejects.toThrow('viteConfigPath: there is no');
  });

  test('a config that cannot be read says how to leave it out', async () => {
    await expect(readProject({ 'vite.config.ts': 'throw new Error("oh no")' })).rejects.toThrow(
      /cannot read vite\.config\.ts: [^]*oh no[^]*viteConfigPath: false/u,
    );
    const root = await outside();
    await Bun.write(join(root, 'vite.config.ts'), 'export default {}');
    await Bun.write(join(root, 'soroe.config.ts'), SOROE_CONFIG);
    await expect(withVite(await loadConfig(root), 'production')).rejects.toThrow(
      'Vite is not installed in this project',
    );
  });

  test('a Vite without resolveConfig() is too old', async () => {
    const root = await outside();
    await Bun.write(join(root, 'vite.config.ts'), 'export default {}');
    await Bun.write(join(root, 'soroe.config.ts'), SOROE_CONFIG);
    await Bun.write(join(root, 'node_modules/vite/index.js'), 'export const version = "1.0.0";');
    await expect(withVite(await loadConfig(root), 'production')).rejects.toThrow(
      'this version of Vite has no resolveConfig()',
    );
  });
});

describe('settings', () => {
  test('define and import.meta.env, from the files of the mode', async () => {
    const files = {
      '.env': 'VITE_A=all\nAPP_B=prefix\nSECRET=no',
      '.env.development': 'VITE_MODE=dev',
      '.env.production': 'VITE_MODE=prod',
      'vite.config.ts': `export default ({ mode, command }) => ({
        envPrefix: ['VITE_', 'APP_'],
        define: {
          __NAME__: JSON.stringify('x'), __OBJECT__: { a: 1 }, __CODE__: 'window.name',
          __BROKEN__: 'a b', 'not a name': '1', 'import.meta.env.VITE_SET': '"by define"',
          __FROM__: JSON.stringify(command + ' ' + mode),
        },
      });`,
    };
    const { define } = await readProject(files);
    expect(env(define)).toEqual({
      VITE_A: 'all',
      APP_B: 'prefix',
      VITE_MODE: 'prod',
      VITE_SET: 'by define',
      MODE: 'production',
      DEV: false,
      PROD: true,
      SSR: false,
      BASE_URL: './',
    });
    expect(define).toMatchObject({
      __NAME__: '"x"',
      __OBJECT__: '{"a":1}',
      __CODE__: 'window.name',
      __FROM__: '"build production"',
      'import.meta.env.VITE_MODE': '"prod"',
    });
    expect(define['__BROKEN__']).toBeUndefined();
    expect(define['not a name']).toBeUndefined();

    const dev = await readProject(files, 'development');
    expect(env(dev.define)).toMatchObject({ VITE_MODE: 'dev', DEV: true, BASE_URL: '/' });
  });

  test('soroe.config wins over the Vite config, and viteFinal changes it', async () => {
    const config = await readProject({
      'vite.config.ts': 'export default Promise.resolve({ define: { __A__: "1", __B__: "1" } });',
      'soroe.config.ts': `export default {
        define: { __A__: '2' },
        viteFinal: (config, { configType }) => ({
          ...config, define: { ...config.define, __C__: JSON.stringify(configType) },
        }),
      };`,
    });
    expect(config.define).toMatchObject({ __A__: '2', __B__: '1', __C__: '"PRODUCTION"' });

    // Without a vite.config, and changing its argument in place
    const alone = await readProject(
      {
        'soroe.config.ts': `export default {
          viteFinal: (config, { configType }) => { config.define = { __C__: JSON.stringify(configType) }; },
        };`,
      },
      'development',
    );
    expect(alone.define['__C__']).toBe('"DEVELOPMENT"');
    await expect(
      readProject({
        'soroe.config.ts': 'export default { viteFinal() { throw new Error("oh no") } };',
      }),
    ).rejects.toThrow('cannot read viteFinal');
  });

  test('aliases, in both forms, but not those of Vite itself', async () => {
    const { vite } = await openVite({
      'vite.config.ts': `export default { resolve: { alias: [
        { find: /^~(.*)/, replacement: '/x/$1' }, { find: '@', replacement: '/src' }, { find: 'no' },
      ] } };`,
    });
    expect(vite.aliases).toEqual([
      // oxlint-disable-next-line require-unicode-regexp -- 上の設定に書いたまま
      { find: /^~(.*)/, replacement: '/x/$1' },
      { find: '@', replacement: '/src' },
    ]);
  });

  test('resolve.tsconfigPaths also reads the tsconfigs that tsconfig.json refers to', async () => {
    const { vite, root } = await openVite({
      'vite.config.ts': 'export default { resolve: { tsconfigPaths: true } };',
      'tsconfig.json': `{ // as in Vite's templates
        "files": [], "references": [{ "path": "./tsconfig.app.json" }, { "path": "./lib" }, { "path": "./gone.json" }] }`,
      'tsconfig.app.json':
        '{ "compilerOptions": { "paths": { "@/*": ["./src/*"], "one": ["./src/one.ts"], "none": [] } } }',
      'lib/tsconfig.json':
        '{ "compilerOptions": { "baseUrl": "..", "paths": { "lib/*": ["l/*"] } } }',
    });
    expect(vite.aliases).toEqual([
      { find: '@', replacement: join(root, 'src') },
      { find: new RegExp(`^${RegExp.escape('one')}$`, 'u'), replacement: join(root, 'src/one.ts') },
      { find: 'lib', replacement: join(root, 'l') },
    ]);
  });

  test('publicDir takes the place of public/, unless staticDirs is set', async () => {
    const files = { 'assets/a.txt': 'a', 'public/b.txt': 'b' };
    const moved = await readProject({
      ...files,
      'vite.config.ts': "export default { publicDir: 'assets' };",
    });
    expect(moved.staticDirs).toEqual([{ from: join(moved.root, 'assets'), to: '/' }]);
    const off = await readProject({
      ...files,
      'vite.config.ts': 'export default { publicDir: false };',
    });
    expect(off.staticDirs).toEqual([]);
    const usual = await readProject({ ...files, 'vite.config.ts': 'export default {};' });
    expect(usual.staticDirs.map((d) => d.from)).toEqual([join(usual.root, 'public')]);
    const set = await readProject({
      ...files,
      'vite.config.ts': "export default { publicDir: 'assets' };",
      'soroe.config.ts': "export default { staticDirs: ['public'] };",
    });
    expect(set.staticDirs.map((d) => d.from)).toEqual([join(set.root, 'public')]);
  });

  test('the source of JSX', async () => {
    const config = await readProject({
      'vite.config.ts': "export default { oxc: { jsx: { importSource: 'hono/jsx/dom' } } };",
    });
    const named = await viteBundling(config);
    expect(named.options).toEqual({
      jsx: { runtime: 'automatic', importSource: 'hono/jsx/dom' },
    });
    const plain = await readProject({
      'vite.config.ts': 'export default { build: { sourcemap: true, minify: false } }',
    });
    const { options } = await viteBundling(plain);
    expect(options).toEqual({});
    // For `soroe build`, the build settings of the Vite config come with it
    const forBuild = await viteBundling(plain, true);
    expect(forBuild.options).toEqual({ sourcemap: 'linked', minify: false });
  });
});

describe('plugins', () => {
  const named = (...names: string[]): string =>
    `export default { plugins: [${names.map((n) => `{ name: '${n}' }`).join(', ')}] };`;

  test('those of frameworks, tests and Bun’s own work are left out', async () => {
    const { vite } = await openVite({
      'vite.config.ts': `export default { plugins: [
        { name: 'mine' }, false, null, [[{ name: 'nested' }]], Promise.resolve({ name: 'later' }),
        { name: 'soroe:test' }, { name: 'vitest' }, { name: 'react-router' },
        { name: 'vite:react-refresh' }, { name: 'vite:react-babel' }, { name: 'vite:legacy-post' },
      ] };`,
    });
    const names = vite.plugins.map((p) => p['name']);
    // React Router's own plugin makes way for Soroe's (src/compile/vite/frameworks.ts), which runs first
    expect(names).toEqual(['soroe:react-router', 'mine', 'nested', 'later', 'vite:react-babel']);
  });

  test('plugins that only write a library’s type declarations are left out', async () => {
    // Their buildStart type-checks the whole project, and what they make is written with Vite's bundle
    const { vite } = await openVite({
      'vite.config.ts': named(
        'vite:dts',
        'unplugin-dts',
        'vite-plugin-dts',
        'mine',
        'vite:dts-not',
      ),
    });
    expect(vite.plugins.map((p) => p['name'])).toEqual(['mine', 'vite:dts-not']);
  });

  test('what a plugin adds to the config counts', async () => {
    const { define } = await readProject({
      'vite.config.ts':
        'export default { plugins: [{ name: "a", config: () => ({ define: { __P__: "3" } }) }] };',
    });
    expect(define['__P__']).toBe('3');
  });

  test('plugins that need Vite’s own build are named', async () => {
    const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
    await readProject({ 'vite.config.ts': named('unocss:global') });
    const lines = warn.mock.calls.map(String);
    warn.mockRestore();
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('unocss');
    expect(lines[0]).toContain('@unocss/postcss');
  });

  test('.vue and .svelte files get soroe’s own loader, once', async () => {
    const vue = ownPath('#internal/compile/plugins/vue');
    const svelte = ownPath('#internal/compile/plugins/svelte');
    const both = await readProject({
      'vite.config.ts': named('vite:vue', 'vite-plugin-svelte:config'),
    });
    expect(both.plugins).toEqual([vue, svelte]);
    expect(both.vite?.plugins).toEqual([]);

    const root = await project({
      'soroe.config.ts': SOROE_CONFIG,
      'vite.config.ts': named('vite:vue', 'vite-plugin-svelte', 'vite-plugin-sveltekit-setup'),
      'bunfig.toml': '[serve.static]\nplugins = ["@soroe/soroe/plugins/vue"]\n',
    });
    // The repository itself is the installed package
    await mkdir(join(root, 'node_modules/@soroe'), { recursive: true });
    await symlink(join(import.meta.dir, '../../..'), join(root, 'node_modules/@soroe/soroe'));
    const listed = await withVite(await loadConfig(root), 'production');
    expect(listed.plugins).toEqual([vue]);
  });
});

test('an edit of the Vite config asks for a restart', async () => {
  const config = await readProject({ 'vite.config.ts': 'export default {}' }, 'development');
  const warn = spyOn(console, 'warn').mockImplementation(() => undefined);
  await refreshVite(config, [join(config.root, 'src/a.ts')]);
  expect(warn).not.toHaveBeenCalled();
  await refreshVite(config, [join(config.root, 'vite.config.ts')]);
  expect(String(warn.mock.calls[0])).toContain('restart the dev server');
  warn.mockRestore();
});
