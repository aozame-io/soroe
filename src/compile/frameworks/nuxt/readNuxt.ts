/**
 * Loads the project with its own Nuxt (as `nuxt prepare` does: config, layers, modules, no Vite
 * build) and writes down what the bundler plugin needs: `bun readNuxt.ts <root> <build dir> <options>`.
 * ./project.ts runs it in a process of its own, because loading is asynchronous and Bun's dev
 * server needs a plugin's setup to be synchronous.
 *
 * Next to `manifest.json`, the build dir gets Nuxt's generated modules (`#build/*`).
 */
import { isAbsolute, join, relative, resolve } from 'node:path';

import { isRecord } from '../../../shared/guards';
import { readJson } from '../../../shared/model/read';
import { ownPath } from '../../../shared/ownPaths';
import { call, importFrom, list, record, text, warnings, type Loose } from './loose';
import { SettingsModel } from './nuxtModel';
import type { NuxtManifest, NuxtSettings, RouteRecord } from './project';
import { NITRO_ALIASES, postcssPlugins, virtualModules, viteParts } from './viteParts';

type Hook = (name: string, fn: (...args: unknown[]) => unknown) => void;

/** Modules that only make sense in the running app; `@storybook-vue/nuxt` drops the first too. */
const TEST_UTILS = /^@nuxt\/test-utils(?:\/module)?$/u;

/**
 * Pages as plain route records. Their components stay out (the catalog would compile every page);
 * names, paths and params are what `useRoute()`, `<NuxtLink>` and `router.resolve()` need.
 */
export function routeRecords(pages: unknown): RouteRecord[] {
  return list(pages).flatMap((page): RouteRecord[] => {
    if (!isRecord(page) || typeof page['path'] !== 'string') return [];
    const children = routeRecords(page['children']);
    return [
      {
        path: page['path'],
        ...(typeof page['name'] === 'string' ? { name: page['name'] } : {}),
        ...(children.length > 0 ? { children } : {}),
      },
    ];
  });
}

/** Generated modules that would reach out of the catalog are written with other contents. */
export function replacedTemplates(routes: RouteRecord[]): Record<string, string> {
  const data = JSON.stringify(ownPath('#internal/compile/frameworks/nuxt/mocks/data'));
  const fetch = `export { $fetch } from ${data};\n`;
  return {
    'routes.mjs': [
      "import { h } from 'vue';",
      "const Empty = { name: 'SoroePage', render: () => h('div', { 'data-nuxt-page': '' }) };",
      'const records = (list) => list.map((r) => ({ ...r, component: Empty, ...(r.children ? { children: records(r.children) } : {}) }));',
      'export function handleHotUpdate() {}',
      `export default records(${JSON.stringify([...routes, { path: '/:pathMatch(.*)*' }])});`,
      '',
    ].join('\n'),
    // Route middleware (sign-in redirects...) guards pages, and stories have none
    'middleware.mjs': 'export const globalMiddleware = [];\nexport const namedMiddleware = {};\n',
    'fetch.mjs': fetch,
    'fetch.client.mjs': fetch,
  };
}

/** Settings of official modules that count on Nuxt's server, which the catalog does not have. */
export function withoutServer(options: Loose): void {
  // `/_ipx/...` URLs are answered by the server; other providers (Cloudinary...) work as they are
  const image = record(options['image']);
  if ([undefined, 'auto', 'ipx', 'ipxStatic'].some((p) => p === image['provider']))
    options['image'] = { ...image, provider: 'none' };
  // Icons of installed collections come from the server too, unless they are bundled
  const icon = record(options['icon']);
  options['icon'] = {
    ...icon,
    clientBundle: { scan: true, sizeLimitKb: 0, ...record(icon['clientBundle']) },
  };
}

function disableModules(hook: Hook, disabled: readonly string[]): void {
  hook('module:before', (module) => {
    if (!isRecord(module)) return;
    const meta = record(module['meta']);
    const ids = [module['name'], meta['name'], meta['configKey']].map((id) => text(id));
    // `meta.storybook: false` is how a module opts out of Storybook
    if (
      meta['storybook'] === false ||
      ids.some((id) => TEST_UTILS.test(id) || disabled.includes(id))
    )
      meta['disabled'] = true;
  });
}

/** Folders whose files Nuxt turns into auto-imports, components or generated modules. */
function watchedDirs(options: Loose, imports: string[], components: string[]): string[] {
  const dirs = list(options['_layers']).flatMap((layer) => {
    const config = record(record(layer)['config']);
    const src = text(config['srcDir']);
    const names = record(config['dir']);
    return ['plugins', 'layouts', 'pages'].map((key) => resolve(src, text(names[key]) || key));
  });
  return [...new Set([...dirs, ...imports, ...components])];
}

export async function readNuxt(
  root: string,
  buildDir: string,
  settings: NuxtSettings,
): Promise<NuxtManifest> {
  const nuxtDir = join(await Bun.resolve('nuxt/package.json', root), '..');
  const kit = await importFrom('@nuxt/kit', nuxtDir);
  const nuxt = record(
    await call(kit, 'loadNuxt', [
      {
        cwd: root,
        dev: false,
        ready: false,
        overrides: {
          _prepare: true,
          appId: 'nuxt-app',
          buildDir,
          buildId: 'soroe',
          devtools: { enabled: false },
          experimental: { appManifest: false },
          pages: true,
          ssr: false,
          telemetry: false,
        },
      },
    ]),
  );
  const hook: Hook = (name, fn) => {
    call(nuxt, 'hook', [name, fn]);
  };
  const options = record(nuxt['options']);
  // `modules` entries are left out before they are even looked up
  const { disabledModules = [] } = settings;
  const wanted = (entry: unknown): boolean => {
    const name = text(Array.isArray(entry) ? list(entry)[0] : entry);
    return !TEST_UTILS.test(name) && !disabledModules.includes(name);
  };
  [options, ...list(options['_layers']).map((l) => record(record(l)['config']))].forEach(
    (target) => {
      if (Array.isArray(target['modules'])) target['modules'] = target['modules'].filter(wanted);
    },
  );
  disableModules(hook, disabledModules);
  hook('modules:before', () => {
    withoutServer(options);
  });

  let unimport: Loose = {};
  let components: unknown[] = [];
  let importDirs: string[] = [];
  let componentDirs: string[] = [];
  let pages: unknown = [];
  hook('imports:context', (context) => {
    unimport = record(context);
  });
  hook('imports:dirs', (dirs) => {
    importDirs = list(dirs).map((d) => text(isRecord(d) ? (d['glob'] ?? d['path']) : d));
  });
  hook('components:dirs', (dirs) => {
    componentDirs = list(dirs).map((d) => text(isRecord(d) ? d['path'] : d));
  });
  hook('components:extend', (found) => {
    components = list(found);
  });
  hook('pages:resolved', (found) => {
    pages = found;
  });
  hook('pages:routerOptions', (context) => {
    list(record(context)['files']).push({
      path: ownPath('#internal/compile/frameworks/nuxt/app/routerOptions'),
    });
  });
  await call(nuxt, 'ready', []);
  const vite = await viteParts(nuxt, options);
  await call(kit, 'buildNuxt', [nuxt]);

  const generated = new Map<string, string>(
    Object.entries(record(nuxt['vfs']))
      .filter(
        ([path]) =>
          isAbsolute(path) && path.endsWith('js') && !relative(buildDir, path).startsWith('..'),
      )
      .map(([path, code]) => [path, text(code)]),
  );
  const routes = routeRecords(pages);
  Object.entries(replacedTemplates(routes)).forEach(([name, code]) => {
    generated.set(join(buildDir, name), code);
  });
  const alias = Object.fromEntries(
    Object.entries(record(options['alias'])).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
  const known = [...Object.keys(alias), '#components', ...NITRO_ALIASES];
  Object.assign(alias, await virtualModules(generated, known, vite.plugins, buildDir));
  // `#build/plugins` is the client one here, as in Nuxt's client build
  generated.forEach((code, path) => {
    const general = path.replace(/\.client(?=\.\w+$)/u, '');
    if (!generated.has(general)) generated.set(general, code);
  });
  await Promise.all([...generated].map(([path, code]) => Bun.write(path, code)));

  // With NUXT_PUBLIC_* applied, as the running server would
  const readConfig = (): Loose => record(call(kit, 'useRuntimeConfig', []));
  const context = record(kit['nuxtCtx']);
  const run = kit['runWithNuxtContext'];
  const runtimeConfig = record(
    typeof run === 'function'
      ? Reflect.apply(run, undefined, [nuxt, readConfig])
      : call(context, 'call', [nuxt, readConfig]),
  );
  const app = record(options['app']);
  const head = record(app['head']);
  const absolute = (dir: string): string =>
    resolve(text(options['srcDir']), dir.replace(/(?:\/\*+)+(?:\.[^/]*)?$/u, ''));
  const catalog = {
    // Never the private half: this ends up in the browser
    runtimeConfig: { public: record(runtimeConfig['public']), app: record(runtimeConfig['app']) },
    head: Object.fromEntries(
      // Not `script`: analytics and the like have no place in a catalog
      ['link', 'style', 'htmlAttrs', 'bodyAttrs'].flatMap((key) =>
        head[key] === undefined ? [] : [[key, head[key]]],
      ),
    ),
  };
  await Bun.write(
    join(buildDir, 'soroe.mjs'),
    `export const catalog = ${JSON.stringify(catalog)};\n`,
  );
  const installed = list(options['_installedModules']).map((m) => text(record(m)['entryPath']));
  const plugins = await postcssPlugins(options, vite, [
    root,
    ...installed.filter((path) => isAbsolute(path)),
    nuxtDir,
  ]);
  const postcss = Object.keys(plugins).length > 0;
  if (postcss)
    await Bun.write(join(buildDir, '.postcssrc.json'), JSON.stringify({ plugins }, undefined, 2));
  const imports: unknown = await call(unimport, 'getImports', []);
  await call(nuxt, 'close', []);
  return {
    root,
    nuxtDir,
    buildDir,
    srcDir: resolve(text(options['srcDir'])),
    layers: list(options['_layers']).map((l) => resolve(text(record(l)['cwd']))),
    publicDirs: list(options['_layers'])
      .map((l) => record(record(l)['config']))
      .map((c) => resolve(text(c['srcDir']), text(record(c['dir'])['public']) || 'public')),
    alias,
    define: vite.define,
    sass: vite.sass,
    postcss,
    warnings,
    imports: list(imports).flatMap((i) => {
      const { name, as, from, priority, type, disabled } = record(i);
      if (typeof name !== 'string' || typeof from !== 'string') return [];
      if (type === true || disabled === true) return [];
      return [
        { name, as: text(as) || name, from, priority: typeof priority === 'number' ? priority : 0 },
      ];
    }),
    components: list(components).flatMap((c) => {
      const { pascalName, filePath, export: exported, mode } = record(c);
      if (typeof pascalName !== 'string' || typeof filePath !== 'string') return [];
      return [
        { name: pascalName, filePath, export: text(exported) || 'default', mode: text(mode) },
      ];
    }),
    keyed: list(record(options['optimization'])['keyedComposables']).flatMap((k) => {
      const { name, argumentLength } = record(k);
      return typeof name === 'string' && typeof argumentLength === 'number'
        ? [{ name, argumentLength }]
        : [];
    }),
    watched: {
      sources: [...new Set(importDirs.filter((d) => d !== '').map(absolute))],
      dirs: watchedDirs(options, [], componentDirs.filter((d) => d !== '').map(absolute)),
    },
  };
}

if (import.meta.main) {
  const [root = '', buildDir = '', settings = '{}'] = process.argv.slice(2);
  const manifest = await readNuxt(root, buildDir, readJson(SettingsModel, settings) ?? {});
  await Bun.write(join(buildDir, 'manifest.json'), JSON.stringify(manifest));
  // Modules may leave watchers or servers open
  // oxlint-disable-next-line unicorn/no-process-exit -- 上のとおり、待っても終わらないことがある
  process.exit(0);
}
