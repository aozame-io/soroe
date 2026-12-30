/**
 * The bundler plugin for projects with a Vite config: aliases, Vite's own syntax and import
 * queries, and the hooks of the project's Vite plugins. `soroe build` (builder.ts) and the dev
 * server (servePlugin.ts) both add it, only when there is such a config.
 *
 * Packages in node_modules are left to Bun, apart from aliases and the modules that plugins make up:
 * Vite's dev server does not run plugins on them either.
 */
import { dirname, isAbsolute, sep } from 'node:path';

import type { BunPlugin, JavaScriptLoader, OnLoadResult, PluginBuilder } from 'bun';

import { isDevServer } from '../bundler/pluginRoot';
import { isOwnFile, setupSingleCopy } from '../bundler/singleCopy';
import { hotStory } from '../indexer/storyHot';
import { directAliases } from './aliasImports';
import {
  containerOf,
  type Container,
  exists,
  nativeFile,
  queryOf,
  scriptType,
  withoutQuery,
} from './container';
import type { Loaded } from './context';
import { type Catalog, queryModule } from './query';
import { plainSyntax } from './syntax';
import type { ViteProject } from './types';

const NAMESPACE = 'soroe-vite';
const PROJECT = String.raw`^(?!.*[\\/]node_modules[\\/]).*`;
const SCRIPT = new RegExp(String.raw`${PROJECT}\.[cm]?[jt]sx?$`, 'u');
/** Files that only a plugin can make sense of (`.yaml`, `.graphql`, `.mdx`): not what Bun or Soroe load. */
const OTHER = new RegExp(
  String.raw`${PROJECT}\.(?!(?:[cm]?[jt]sx?|css|s[ac]ss|less|styl|stylus|json|html|vue|svelte|astro)$)\w+$`,
  'u',
);
const BINARY =
  /\.(?:png|jpe?g|gif|webp|avif|ico|bmp|woff2?|ttf|otf|eot|mp[34]|webm|ogg|wav|pdf|wasm|glb)$/iu;
/** Ids that plugins make up, which packages may import too. */
const MADE_UP = /^(?:virtual:|\0|~|#)/u;

// NUL marks a plugin's own module, but cannot be in a path that Bun prints
const encode = (id: string): string => id.replaceAll('\0', '__x00__');
const decode = (path: string): string => path.replaceAll('__x00__', '\0');

/** Soroe's own files, which no plugin of the project gets (one of its examples may be the project). */
const isSoroes = (path: string, { root }: ViteProject): boolean =>
  isOwnFile(path) && !(isOwnFile(root) && path.startsWith(root + sep));

const inPackage = (path: string): boolean => /[\\/]node_modules[\\/]/u.test(path);

/** The alias keys of the config as one expression. */
function aliasFilter({ aliases }: ViteProject): RegExp | undefined {
  const parts = aliases.map(({ find }) =>
    typeof find === 'string' ? `^${RegExp.escape(find)}(?:/|$)` : `(?:${find.source})`,
  );
  const last = aliases.some(({ find }) => typeof find === 'string' && find.endsWith('/'))
    ? aliases.flatMap(({ find }) =>
        typeof find === 'string' && find.endsWith('/') ? [`^${RegExp.escape(find)}`] : [],
      )
    : [];
  return parts.length === 0 ? undefined : new RegExp([...parts, ...last].join('|'), 'u');
}

const loaderOf = (
  { moduleType }: Loaded,
  id: string,
): JavaScriptLoader | 'css' | 'json' | 'text' => {
  const type = moduleType ?? scriptType(id) ?? (withoutQuery(id).endsWith('.css') ? 'css' : 'js');
  return ['js', 'jsx', 'ts', 'tsx', 'css', 'json', 'text'].includes(type)
    ? // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 上の並びのどれか
      (type as JavaScriptLoader)
    : 'js';
};

const from = (args: { importer: string; namespace: string }): string =>
  args.namespace === NAMESPACE ? decode(args.importer) : args.importer;
const skipped = (path: string, importer: string): boolean =>
  importer === '' || /^(?:https?:|data:|blob:)/u.test(path);

function setupResolve(build: PluginBuilder, container: Container): void {
  const { project } = container;
  const answer = async (
    path: string,
    importer: string,
  ): Promise<{ path: string; namespace?: string } | undefined> => {
    const id = await container.resolve(path, importer);
    if (id === undefined) return undefined;
    if (!exists(id) || queryOf(id) !== '') return { path: encode(id), namespace: NAMESPACE };
    const dir = isAbsolute(importer) ? dirname(withoutQuery(importer)) : project.root;
    return id === nativeFile(path, dir) ? undefined : { path: id };
  };
  const aliases = aliasFilter(project);
  if (aliases !== undefined)
    build.onResolve({ filter: aliases }, (args) =>
      skipped(args.path, args.importer) ? undefined : answer(args.path, from(args)),
    );
  build.onResolve({ filter: /\?/u }, (args) => {
    if (skipped(args.path, args.importer) || inPackage(args.importer)) return undefined;
    return isSoroes(args.importer, project) ? undefined : answer(args.path, from(args));
  });
  // Soroe's own plugins may stand in for a module whoever imports it, packages included
  project.plugins.forEach(({ everywhere }) => {
    if (everywhere instanceof RegExp)
      build.onResolve({ filter: everywhere }, (args) =>
        skipped(args.path, args.importer) ? undefined : answer(args.path, from(args)),
      );
  });
  if (container.has('resolveId'))
    build.onResolve({ filter: /./u }, (args) => {
      if (skipped(args.path, args.importer) || isSoroes(args.importer, project)) return undefined;
      if (inPackage(args.importer) && !MADE_UP.test(args.path)) return undefined;
      // An entry that Soroe wrote names files by path
      if (isAbsolute(args.path) && exists(args.path)) return undefined;
      return answer(args.path, from(args));
    });
}

export function setupVite(build: PluginBuilder, project: ViteProject, catalog: Catalog): void {
  const container = containerOf(project);
  const dev = isDevServer(build);
  // Soroe's router mocks and addons use the project's copy of the router, also when soroe is linked
  setupSingleCopy(build);
  setupResolve(build, container);
  const finish = async (loaded: Loaded, id: string): Promise<Loaded> => ({
    ...loaded,
    code: directAliases(await plainSyntax(loaded.code, id, container), id, container, nativeFile),
  });

  build.onLoad({ filter: SCRIPT }, async ({ path }): Promise<OnLoadResult> => {
    if (isSoroes(path, project)) return undefined;
    const original = await Bun.file(path).text();
    const loaded = (await container.load(path)) ?? { code: original, moduleType: scriptType(path) };
    const { code, moduleType } = await finish(
      await container.script(loaded.code, path, loaded.moduleType),
      path,
    );
    if (code === original) return undefined;
    return {
      contents: hotStory(code, path, original),
      loader: loaderOf({ code, moduleType }, path),
    };
  });

  if (container.has('load') || container.has('transform'))
    build.onLoad({ filter: OTHER }, async ({ path }): Promise<OnLoadResult> => {
      if (isSoroes(path, project)) return undefined;
      const loaded = await container.load(path);
      if (loaded === undefined && BINARY.test(path)) return undefined;
      const original = loaded?.code ?? (await Bun.file(path).text());
      const made = await container.script(original, path, loaded?.moduleType);
      if (loaded === undefined && made.code === original) return undefined;
      const done = await finish(made, path);
      return { contents: done.code, loader: loaderOf(done, path) };
    });

  build.onLoad({ filter: /.*/u, namespace: NAMESPACE }, async ({ path }): Promise<OnLoadResult> => {
    const id = decode(path);
    const file = withoutQuery(id);
    const resolveDir = isAbsolute(id) ? dirname(file) : project.root;
    let loaded = await container.load(id);
    if (loaded === undefined && exists(id)) {
      const code = await queryModule(file, queryOf(id), project, catalog, dev);
      if (code !== undefined) return { contents: code, loader: 'js', resolveDir };
      // Another query makes a module of its own out of the same file
      if (scriptType(file) === undefined)
        return {
          contents: `export { default } from ${JSON.stringify(file)};`,
          loader: 'js',
          resolveDir,
        };
      loaded = { code: await Bun.file(file).text(), moduleType: scriptType(file) };
    }
    if (loaded === undefined) throw new Error(`no Vite plugin gave the code of ${id}`);
    const done = await finish(await container.script(loaded.code, id, loaded.moduleType), id);
    return { contents: done.code, loader: loaderOf(done, id), resolveDir };
  });
}

export const vitePlugin = (project: ViteProject, catalog: Catalog): BunPlugin => ({
  name: 'soroe:vite',
  setup: (build) => {
    setupVite(build, project, catalog);
  },
});
