/**
 * Nuxt projects that have Nuxt installed: what is read from it (readNuxt.ts, project.ts) and how
 * the bundler plugin uses it. Nuxt itself is a stand-in here (./nuxtStandIn.ts).
 */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

import { nuxt } from '../../../src/compile/frameworks/nuxt';
import { staticDirs } from '../../../src/compile/frameworks/nuxt/preset';
import { currentProject, hasNuxt, nuxtProject } from '../../../src/compile/frameworks/nuxt/project';
import {
  isAppFile,
  isRuntimeFile,
  replaceFunction,
} from '../../../src/compile/frameworks/nuxt/projectPlugin';
import { readNuxt, withoutServer } from '../../../src/compile/frameworks/nuxt/readNuxt';
import { postcssPlugins } from '../../../src/compile/frameworks/nuxt/viteParts';
import { findPostcssConfig, POSTCSS_CONFIG_ENV } from '../../../src/compile/styles/postcssConfig';
import { findCss } from '../../../src/compile/styles/resolve';
import { buildStatic } from '../../../src/server/build/static';
import { standInProject } from '../../support/nuxtStandIn';

const CONFIG = `
export const config = {
  modules: ['@nuxt/test-utils/module', 'left-out', ['kept', {}]],
  moduleObjects: [
    { name: 'plain' },
    { name: 'no-storybook', meta: { storybook: false } },
    { name: 'x', meta: { name: 'left-out' } },
  ],
  runtimeConfig: { secret: 'do-not-ship', public: { api: 'https://api.test' }, app: { baseURL: '/' } },
  app: { head: { script: [{ src: '/analytics.js' }], link: [{ rel: 'icon', href: '/i.png' }] } },
  postcss: { plugins: { autoprefixer: {}, cssnano: {} } },
  vite: {
    define: { __RELEASE__: '"r1"', __FLAGS__: { a: 1 }, 'not a name': '1' },
    css: { preprocessorOptions: { scss: { additionalData: '$a: 1;' } } },
  },
  setup(nuxt) {
    nuxt.hook('vite:extend', ({ config }) => {
      config.plugins.push(
        [Promise.resolve({ name: 'throws', resolveId() { throw new Error('needs a server'); } })],
        {
          name: 'locales',
          resolveId: { handler: (id) => (id === '#locale/ja' ? { id: '\\0ja' } : undefined) },
          load: (id) => (id === '\\0ja' ? 'export default { hi: "こんにちは" };' : undefined),
        },
      );
    });
    nuxt.hook('vite:extendConfig', () => { throw new Error('broken module'); });
  },
};
`;

let root = '';
beforeAll(async () => {
  root = await standInProject({
    'nuxt.config.mjs': CONFIG,
    'public/logo.txt': 'logo',
    'bunfig.toml': `[serve.static]\nplugins = [${JSON.stringify(join(import.meta.dir, '../../../src/compile/frameworks/nuxt/plugin.ts'))}]\n`,
    'app/assets/main.css': '.from-config { color: red; }',
    'app/plugins/first.ts': 'export default () => undefined;',
    'app/composables/usePrice.ts': 'export const usePrice = () => ref(5);',
    'app/components/Tag.vue': '<template><em class="tag"><slot /></em></template>',
    'app/components/Card.vue': `<script setup lang="ts">
import { bare } from '#bare';
import { fromNuxt } from 'only-nuxt';
import { Tag as Label } from '#components';
import '~/noted';
const price = usePrice();
const flags = __FLAGS__;
const release = __RELEASE__;
const state = useState<Map<string, () => void>>(() => 'a, (b');
const where = import.meta.client ? 'in the client' : 'on the server';
</script>
<template><div>{{ price }}<Tag>{{ release }}</Tag><LazyTag /><Label />{{ bare }}{{ fromNuxt }}{{ where }}{{ flags }}{{ state }}</div></template>`,
    'app/noted.ts': "globalThis.noted = 'through the alias'; navigateTo('/away');",
    'app/components/Card.stories.ts':
      "import Card from './Card.vue';\nexport default { component: Card };\nexport const One = {};\n",
  });
  await Bun.write(
    join(root, 'soroe.config.ts'),
    `import { nuxt } from ${JSON.stringify(join(import.meta.dir, '../../../src/compile/frameworks/nuxt/index.ts'))};\nexport default nuxt({ root: ${JSON.stringify(root)}, disabledModules: ['left-out'] });\n`,
  );
});
afterAll(async () => {
  delete process.env['SOROE_NUXT_MANIFEST'];
  await rm(root, { recursive: true, force: true });
});

test('readNuxt writes down what the project and its modules configure', async () => {
  const buildDir = join(root, 'read');
  const manifest = await readNuxt(root, buildDir, { disabledModules: ['left-out'] });
  expect(manifest.srcDir).toBe(join(root, 'app'));
  expect(manifest.layers).toEqual([root]);
  expect(manifest.imports.map((i) => i.as)).toEqual(['ref', 'useState', 'navigateTo', 'usePrice']);
  expect(manifest.components.map((c) => c.name)).toEqual(['Card', 'Tag']);
  expect(manifest.define).toEqual({ __RELEASE__: '"r1"', __FLAGS__: '{"a":1}' });
  expect(manifest.sass).toEqual({ additionalData: '$a: 1;' });
  expect(manifest.postcss).toBe(false);
  expect(manifest.warnings.join('\n')).toContain('broken module');
  expect(manifest.watched.sources).toEqual([join(root, 'app/composables'), join(root, 'app/api')]);
  expect(manifest.watched.dirs).toContain(join(root, 'app/components'));
  // the module that only a Vite plugin knows
  expect(await Bun.file(manifest.alias['#locale/ja'] ?? '').text()).toContain('こんにちは');

  const read = (name: string): Promise<string> => Bun.file(join(buildDir, name)).text();
  const catalog = await read('soroe.mjs');
  expect(catalog).toContain('https://api.test');
  expect(catalog).toContain('/i.png');
  expect(catalog).not.toContain('do-not-ship');
  expect(catalog).not.toContain('analytics');
  expect(await read('routes.mjs')).toContain('"children":[{"path":":id","name":"shop-id"}]');
  expect(await read('middleware.mjs')).toContain('globalMiddleware = []');
  expect(await read('plugins.mjs')).toBe(await read('plugins.client.mjs'));
  expect(await read('router.options.mjs')).toContain('nuxt/app/routerOptions');
});

test('official modules that need the server work without it', () => {
  const options: Record<string, unknown> = { icon: { clientBundle: { scan: false } } };
  withoutServer(options);
  expect(options).toEqual({
    image: { provider: 'none' },
    icon: { clientBundle: { scan: false, sizeLimitKb: 0 } },
  });
  const cloud: Record<string, unknown> = { image: { provider: 'cloudinary' } };
  withoutServer(cloud);
  expect(cloud['image']).toEqual({ provider: 'cloudinary' });
});

test("Tailwind's Vite plugin becomes its PostCSS plugin", async () => {
  const vite = { plugins: [{ name: '@tailwindcss/vite:scan' }], define: {}, sass: {} };
  await Bun.write(
    join(root, 'node_modules/@tailwindcss/postcss/package.json'),
    '{ "name": "@tailwindcss/postcss", "main": "./index.js" }',
  );
  await Bun.write(join(root, 'node_modules/@tailwindcss/postcss/index.js'), 'export default 1;');
  const plugins = await postcssPlugins({}, vite, ['/nowhere', root]);
  expect(Object.keys(plugins)[0]).toEndWith('@tailwindcss/postcss/index.js');
  expect(await postcssPlugins({}, vite, ['/nowhere'])).toEqual({});
  const own = { postcss: { plugins: { '@tailwindcss/postcss': {}, cssnano: {} } } };
  expect(await postcssPlugins(own, vite, [root])).toEqual({ '@tailwindcss/postcss': {} });
});

describe('the catalog of a Nuxt project', () => {
  test('builds with its auto-imports, components, aliases and constants', async () => {
    expect(hasNuxt(root)).toBe(true);
    const outDir = join(root, 'out');
    const { files } = await buildStatic({ cwd: root, outDir, quiet: true });
    const read = async (ext: string): Promise<string> => {
      const texts = await Promise.all(
        files.filter((f) => f.endsWith(ext)).map((f) => Bun.file(join(outDir, f)).text()),
      );
      return texts.join('\n');
    };
    const js = await read('.js');
    [
      'r1',
      'a bare alias',
      'only nuxt has it',
      'in the client',
      'through the alias',
      'https://api.test',
    ].forEach((text) => {
      expect(js.includes(text) ? text : `no ${text}`).toBe(text);
    });
    expect(js.includes('on the server')).toBe(false);
    expect(js.includes('do-not-ship')).toBe(false);
    expect(js.includes('location.href=')).toBe(false);
    expect(await read('.css')).toContain('.from-config');
    // `public/` is served at the root
    const logo = await Bun.file(join(outDir, 'logo.txt')).text();
    expect(logo).toBe('logo');
  });

  test('the preset follows the project', () => {
    expect(nuxt({ root }).renderer).toEndWith('nuxt/app/renderer.ts');
    const values = staticDirs([], { configDir: join(root, '.soroe') });
    expect(values).toEqual([{ from: join(root, 'public'), to: '/' }]);
    expect(staticDirs([], { configDir: '/nowhere/.soroe' })).toEqual([]);
  });

  test('a new composable is known without a restart', async () => {
    const before = nuxtProject(root);
    expect(await currentProject(root)).toBe(before);
    await Bun.write(join(root, 'app/composables/useLate.ts'), 'export const useLate = () => 1;');
    await Bun.sleep(30);
    const [after, same] = await Promise.all([currentProject(root), currentProject(root)]);
    expect(after.imports.map((i) => i.as)).toContain('useLate');
    expect(same).toBe(after);
  });

  test('stylesheets know the aliases and the PostCSS plugins of nuxt.config', () => {
    expect(findCss('~/assets/main.css', join(root, 'app/components'))).toBe(
      join(root, 'app/assets/main.css'),
    );
    process.env[POSTCSS_CONFIG_ENV] = join(root, 'given.json');
    try {
      expect(findPostcssConfig(root)).toBe(join(root, 'given.json'));
      expect(findPostcssConfig('/nowhere')).toBeUndefined();
    } finally {
      Reflect.deleteProperty(process.env, POSTCSS_CONFIG_ENV);
    }
  });

  test('a project that Nuxt cannot load says why', async () => {
    const broken = await standInProject({
      'nuxt.config.mjs': 'throw new Error("no such option");',
    });
    try {
      expect(() => nuxtProject(broken)).toThrow('no such option');
    } finally {
      await rm(broken, { recursive: true, force: true });
    }
  });

  test('another source folder moves the story globs', async () => {
    const other = await standInProject({
      'nuxt.config.mjs': 'export const config = { runtimeConfig: {} };',
    });
    try {
      await mkdir(join(other, 'app'), { recursive: true });
      expect(nuxt({ root: other }).stories).toEqual([
        { directory: 'app', files: '**/*.stories.{ts,js}' },
        '{components,src}/**/*.stories.{ts,js}',
      ]);
      nuxtProject(other).srcDir = join(other, 'client');
      expect(nuxt({ root: other }).stories).toEqual([
        { directory: 'client', files: '**/*.stories.{ts,js}' },
      ]);
    } finally {
      await rm(other, { recursive: true, force: true });
    }
  });
});

test('which files are the app, and which are made for Nuxt', () => {
  const layers = ['/p', '/p/node_modules/layer'];
  expect(isAppFile({ layers }, '/p/app/a.ts')).toBe(true);
  expect(isAppFile({ layers }, '/p/node_modules/x/a.ts')).toBe(false);
  expect(isAppFile({ layers }, '/p/node_modules/layer/a.ts')).toBe(true);
  const dirs = { buildDir: '/b', nuxtDir: '/n' };
  expect(isRuntimeFile(dirs, '/b/x.mjs')).toBe(true);
  expect(isRuntimeFile(dirs, '/m/dist/runtime/x.js')).toBe(true);
  expect(isRuntimeFile(dirs, '/m/dist/x.js')).toBe(false);
});

test('replaceFunction keeps the module and its exports, in the style of Nuxt 3 and 4', () => {
  expect(replaceFunction('function go() {}\nexport { go };', 'go', '/mock.ts')).toBe(
    'import { go } from "/mock.ts";\nfunction __nuxt_go() {}\nexport { go };',
  );
  expect(replaceFunction('export const go = 1;', 'go', '/mock.ts')).toBe(
    'import { go } from "/mock.ts";\nconst __nuxt_go = 1;\nexport { go };',
  );
  expect(() => replaceFunction('', 'go', '/mock.ts')).toThrow('has no go()');
});
