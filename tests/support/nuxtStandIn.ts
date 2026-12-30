/**
 * A stand-in for Nuxt in a temporary project: the few functions of `@nuxt/kit`, `unimport` and
 * Nuxt's app code that soroe calls, with the shapes of Nuxt 4.7. The real one is checked by
 * scripts/projects/nuxtProject.ts (`mise run test:nuxt`).
 */
import { mkdir, mkdtemp, realpath, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPO = resolve(import.meta.dir, '../..');

const KIT = `
import { join } from 'node:path';
export async function loadNuxt({ cwd, overrides }) {
  const { config } = await import(join(cwd, 'nuxt.config.mjs'));
  const hooks = [];
  const src = join(cwd, 'app');
  const buildDir = overrides.buildDir;
  const nuxt = {
    vfs: {},
    hook: (name, fn) => void hooks.push([name, fn]),
    callHook: async (name, ...args) => { for (const [n, fn] of hooks) if (n === name) await fn(...args); },
    options: {
      ...config, srcDir: src,
      _layers: [{ cwd, config: { srcDir: src, dir: { public: join(cwd, 'public') }, modules: config.modules } }],
      _installedModules: [{ entryPath: join(cwd, 'node_modules/some-module/index.js') }],
      alias: { '~': src + '/', '@': src + '/', '#build': buildDir + '/', '#app': join(cwd, 'node_modules/nuxt/dist/app') + '/', '#imports': join(buildDir, 'imports'), '#bare': 'bare-package' },
      optimization: { keyedComposables: [{ name: 'useState', argumentLength: 2 }] },
    },
    close: async () => {},
    async ready() {
      await nuxt.callHook('modules:before');
      nuxt.seen = [];
      for (const module of config.moduleObjects ?? []) { await nuxt.callHook('module:before', module); if (!module.meta?.disabled) nuxt.seen.push(module.name); }
      config.setup?.(nuxt);
    },
  };
  return nuxt;
}
export async function buildNuxt(nuxt) {
  const { readdirSync, existsSync } = await import('node:fs');
  const src = nuxt.options.srcDir, build = nuxt.options.alias['#build'];
  const all = (dir) => (existsSync(join(src, dir)) ? readdirSync(join(src, dir)).sort() : []);
  const imports = [
    { name: 'ref', from: 'vue' }, { name: 'useState', from: '#app/state' }, { name: 'navigateTo', from: '#app/composables/router' },
    { name: 'SomeType', from: 'x', type: true }, { name: 'off', from: 'x', disabled: true },
    ...all('composables').map((f) => ({ name: f.replace('.ts', ''), from: join(src, 'composables', f), priority: 1 })),
  ];
  await nuxt.callHook('imports:context', { getImports: async () => imports });
  await nuxt.callHook('imports:dirs', [join(src, 'composables'), { glob: join(src, 'api/**'), path: src }]);
  await nuxt.callHook('components:dirs', [{ path: join(src, 'components') }, join(src, 'components/global')]);
  await nuxt.callHook('components:extend', all('components').filter((f) => f.endsWith('.vue')).map((f) => ({ pascalName: f.replace('.vue', ''), filePath: join(src, 'components', f), export: 'default', mode: 'all' })));
  await nuxt.callHook('pages:resolved', [{ name: 'shop', path: '/shop', children: [{ name: 'shop-id', path: ':id' }] }, { file: 'x' }]);
  const router = { files: [] };
  await nuxt.callHook('pages:routerOptions', router);
  const template = (name, code) => { nuxt.vfs[build + name] = code; };
  template('css.mjs', "import '~/assets/main.css';");
  template('plugins.client.mjs', "import first from '" + join(src, 'plugins/first.ts') + "'; export default [first];");
  template('app.config.mjs', 'export default { theme: { color: "green", radius: 4 } };');
  template('imports.mjs', "export { useState } from '#app/state';");
  template('router.options.mjs', 'export default ' + JSON.stringify(router.files) + ';');
  template('locales.mjs', "export default () => import('#locale/ja');");
  nuxt.vfs['#build/ignored'] = '';
  nuxt.vfs['/elsewhere/x.mjs'] = '';
}
export const runWithNuxtContext = (nuxt, fn) => { globalThis.standInNuxt = nuxt; return fn(); };
export const useRuntimeConfig = () => globalThis.standInNuxt.options.runtimeConfig;
`;

const UNIMPORT = `
export function createUnimport({ imports }) {
  return {
    async injectImports(code) {
      let out = code.replace(/import\\s*\\{[^}]*\\}\\s*from\\s*['"]#imports['"];?/g, '');
      const text = out.replace(/(["'])(?:(?!\\1).)*\\1/g, '');
      const used = imports.filter((i) => new RegExp('(?<![\\\\w$.])(?:_ctx\\\\.)?' + i.as + '\\\\b').test(text) && !new RegExp('(?:const|function|import \\\\{[^}]*)\\\\s*' + i.as + '\\\\b').test(text));
      for (const i of used) out = out.replaceAll('_ctx.' + i.as, i.as);
      return { code: used.map((i) => 'import { ' + i.name + ' as ' + i.as + ' } from ' + JSON.stringify(i.from) + ';\\n').join('') + out };
    },
  };
}
`;

const PACKAGES: Record<string, string> = {
  'nuxt/package.json':
    '{ "name": "nuxt", "version": "4.7.1", "dependencies": { "vue": "3", "only-nuxt": "1" } }',
  'nuxt/node_modules/only-nuxt/package.json': '{ "name": "only-nuxt", "main": "./index.js" }',
  'nuxt/node_modules/only-nuxt/index.js': 'export const fromNuxt = "only nuxt has it";',
  'nuxt/dist/app/nuxt.js': `
    import { reactive } from 'vue';
    const contexts = new Map();
    export function getNuxtAppCtx(id) {
      return { set: (n) => contexts.set(id, n), unset: () => contexts.delete(id), tryUse: () => contexts.get(id) };
    }
    export const useNuxtApp = () => contexts.get('nuxt-app');
    export function createNuxtApp({ id, vueApp, payload }) {
      return { _id: id, _scope: { stop() {} }, _route: {}, vueApp, payload, isHydrating: true, hooks: { callHook: async () => {} },
        runWithContext: (fn) => fn(), $router: { currentRoute: { value: { params: {}, meta: {} } } } };
    }
    export async function applyPlugins(nuxt, plugins) { for (const p of plugins) await p(nuxt); }`,
  'nuxt/dist/app/state.js':
    "import { ref } from 'vue'; export const useState = (...args) => ref(args.map((a) => typeof a).join());",
  'nuxt/dist/app/components/injections.js': "export const PageRouteSymbol = Symbol('route');",
  'nuxt/dist/app/composables/head.js': 'export const useHead = () => {};',
  'nuxt/dist/app/composables/router.js':
    'const navigateTo = (to) => { location.href = to; };\nconst other = () => navigateTo("/x");\nexport { navigateTo, other };',
  'nuxt/dist/app/composables/cookie.js':
    'export function useCookie(name) { return document.cookie + name; }',
  '@nuxt/kit/package.json': '{ "name": "@nuxt/kit", "type": "module", "main": "./index.js" }',
  '@nuxt/kit/index.js': KIT,
  'unimport/package.json': '{ "name": "unimport", "type": "module", "main": "./index.js" }',
  'unimport/index.js': UNIMPORT,
  'vue-router/package.json': '{ "name": "vue-router", "type": "module", "main": "./index.js" }',
  'vue-router/index.js': 'export const createMemoryHistory = (base) => ({ base });',
  'bare-package/package.json': '{ "name": "bare-package", "type": "module", "main": "./index.js" }',
  'bare-package/index.js': 'export const bare = "a bare alias";',
};

/** Writes a project with the stand-in installed; `files` are its own (`nuxt.config.mjs` included). */
export async function standInProject(files: Record<string, string>): Promise<string> {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'soroe-nuxt-test-')));
  const all = Object.entries({
    ...Object.fromEntries(
      Object.entries(PACKAGES).map(([path, code]) => [`node_modules/${path}`, code]),
    ),
    'package.json': '{ "private": true, "type": "module" }',
    ...files,
  });
  await Promise.all(all.map(([path, code]) => Bun.write(join(root, path), code)));
  await mkdir(join(root, 'node_modules/@soroe'), { recursive: true });
  await Promise.all(
    ['vue', '@vue'].map((name) =>
      symlink(join(REPO, 'node_modules', name), join(root, 'node_modules', name)),
    ),
  );
  return root;
}
