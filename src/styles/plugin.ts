/**
 * Bundler plugin for stylesheets: Sass files and the project's PostCSS config (compile.ts), as
 * Storybook's Vite builder supports out of the box. `soroe dev` (devBunfig.ts) and `soroe build`
 * (builder.ts) both add it after the project's own plugins, so a plugin that takes CSS files
 * itself (`bun-plugin-tailwind`) goes first.
 *
 * Plain CSS in a project without a PostCSS config never comes here, except CSS Modules on the dev
 * server (dev.ts says why).
 */
import { dirname, resolve } from 'node:path';

import type { BunPlugin, PluginBuilder } from 'bun';

import { pluginRoot } from '../frameworks/pluginRoot';
import { PACKAGE_ROOT } from '../ownPaths';
import { compileStyle } from './compile';
import { isCssModule, serveStyle } from './dev';
import { findPostcssConfig } from './postcssConfig';
import { externalPublicUrls } from './publicUrls';

const SASS = /\.s[ac]ss$/u;
const CSS = /\.css$/u;
const SASS_NAMESPACE = 'soroe-sass';
const TEXT_NAMESPACE = 'soroe-css-text';
/** soroe's own stylesheets (examples/ in this repository are projects, not soroe). */
const isOwn = (path: string): boolean => path.startsWith(resolve(PACKAGE_ROOT, 'src'));

async function readText(path: string): Promise<string> {
  const file = Bun.file(path);
  return (await file.exists()) ? file.text() : '';
}

/** `import css from './a.css' with { type: 'text' }` stays text; a plugin can't see that in Bun 1.5.0. */
function keepTextImports(build: PluginBuilder): void {
  const sources = new Map<string, Promise<string>>();
  build.onResolve({ filter: CSS }, async ({ path, importer, resolveDir }) => {
    if (!path.startsWith('.') || !/\.[cm]?[jt]sx?$/u.test(importer)) return undefined;
    let source = sources.get(importer);
    if (source === undefined) {
      source = readText(importer);
      sources.set(importer, source);
    }
    const text = await source;
    const isText = text
      .split(/(?<=['"])\s*with\s*\{\s*type:\s*['"]text['"]/u)
      .slice(0, -1)
      .some((before) => before.endsWith(`'${path}'`) || before.endsWith(`"${path}"`));
    return isText ? { path: resolve(resolveDir, path), namespace: TEXT_NAMESPACE } : undefined;
  });
  build.onLoad({ filter: /.*/u, namespace: TEXT_NAMESPACE }, async ({ path }) => ({
    contents: await Bun.file(path).text(),
    loader: 'text',
  }));
}

function setupBuild(build: PluginBuilder, root: string): void {
  // Bun takes a file for a CSS Module by its name, so Sass is handed over under a `.css` name
  build.onResolve({ filter: new RegExp(`^${SASS_NAMESPACE}:`, 'u') }, ({ path }) => ({
    path: path.slice(SASS_NAMESPACE.length + 1),
    namespace: SASS_NAMESPACE,
  }));
  build.onLoad({ filter: SASS }, ({ path }) => {
    const from = JSON.stringify(
      `${SASS_NAMESPACE}:${path}${isCssModule(path) ? '.module.css' : '.css'}`,
    );
    return {
      contents: isCssModule(path) ? `export { default } from ${from};` : `import ${from};`,
      loader: 'js',
    };
  });
  build.onLoad({ filter: /.*/u, namespace: SASS_NAMESPACE }, async ({ path }) => {
    const file = path.replace(/(?:\.module)?\.css$/u, '');
    const { css } = await compileStyle(file, root);
    return { contents: css, loader: 'css', resolveDir: dirname(file) };
  });
  externalPublicUrls(build);
}

export function setupStyles(build: PluginBuilder): void {
  const root = pluginRoot(build);
  // Only `Bun.build` has entry points in its config; the dev server's plugins get none
  const config: object = build.config;
  const dev = !('entrypoints' in config);
  const postcss = findPostcssConfig(root) !== undefined;
  if (postcss) keepTextImports(build);
  if (!dev) {
    setupBuild(build, root);
    if (!postcss) return;
    build.onLoad({ filter: CSS }, async ({ path }) => {
      if (isOwn(path)) return undefined;
      const { css } = await compileStyle(path, root);
      return { contents: css, loader: 'css' };
    });
    return;
  }
  build.onLoad({ filter: /\.(?:css|s[ac]ss)$/u }, async ({ path }) => {
    if (isOwn(path) || !(postcss || SASS.test(path) || isCssModule(path))) return undefined;
    return { contents: await serveStyle(path, root), loader: 'js' };
  });
}

const stylesPlugin: BunPlugin = { name: 'soroe:styles', setup: setupStyles };

export default stylesPlugin;
