/**
 * Bundler plugin for stylesheets: Sass, Less and Stylus files and the project's PostCSS config (compile.ts), as
 * Storybook's Vite builder supports out of the box. `soroe dev` (devBunfig.ts) and `soroe build`
 * (builder.ts) both add it after the project's own plugins, so a plugin that takes CSS files
 * itself (`bun-plugin-tailwind`) goes first.
 *
 * Plain CSS in a project without a PostCSS config never comes here, except CSS Modules on the dev
 * server (dev.ts says why).
 */
import { dirname, join, resolve, sep } from 'node:path';

import type { BunPlugin, PluginBuilder } from 'bun';

import { ownDir, PACKAGE_ROOT } from '../../shared/ownPaths';
import { isDevServer, pluginRoot } from '../bundler/pluginRoot';
import type { Style } from './compile';
import { isCssModule, PREPROCESSED, STYLESHEET } from './languages';
import { hasStyleSteps } from './postcssConfig';
import { externalPublicUrls } from './publicUrls';
import { classNames, styleSettings } from './settings';

const CSS = /\.css$/u;
const COMPILED_NAMESPACE = 'soroe-compiled-css';
const TEXT_NAMESPACE = 'soroe-css-text';
const OWN = [join(PACKAGE_ROOT, 'src'), ownDir('#ui/tokens.css')].map((dir) => dir + sep);
/** soroe's own stylesheets, which the project's PostCSS leaves alone (examples/ in this repository are projects, not soroe). */
const isOwn = (path: string): boolean => OWN.some((dir) => path.startsWith(dir));
const asWritten = async (path: string): Promise<Style> => ({
  css: await readText(path),
  files: [],
  dirs: [],
});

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

/** The compiler is loaded when a stylesheet needs it: most projects have only plain CSS. */
async function compiled(file: string, root: string): Promise<string> {
  const { compileStyle } = await import('./compile');
  const { css } = await compileStyle(file, root);
  return css;
}

function setupBuild(build: PluginBuilder, root: string): void {
  // Bun takes a file for a CSS Module by its name, so compiled CSS is handed over under a `.css` name
  build.onResolve({ filter: new RegExp(`^${COMPILED_NAMESPACE}:`, 'u') }, ({ path }) => ({
    path: path.slice(COMPILED_NAMESPACE.length + 1),
    namespace: COMPILED_NAMESPACE,
  }));
  build.onLoad({ filter: PREPROCESSED }, ({ path }) => {
    const from = JSON.stringify(
      `${COMPILED_NAMESPACE}:${path}${isCssModule(path) ? '.module.css' : '.css'}`,
    );
    return {
      contents: isCssModule(path) ? classNames(from, root) : `import ${from};`,
      loader: 'js',
    };
  });
  build.onLoad({ filter: /.*/u, namespace: COMPILED_NAMESPACE }, async ({ path }) => {
    const file = path.replace(/(?:\.module)?\.css$/u, '');
    return { contents: await compiled(file, root), loader: 'css', resolveDir: dirname(file) };
  });
  externalPublicUrls(build);
}

export function setupStyles(build: PluginBuilder): void {
  const root = pluginRoot(build);
  const postcss = hasStyleSteps(root);
  if (postcss) keepTextImports(build);
  if (!isDevServer(build)) {
    setupBuild(build, root);
    if (styleSettings(root).localsConvention !== undefined)
      build.onLoad({ filter: /\.module\.css$/u }, ({ path }) =>
        isOwn(path)
          ? undefined
          : {
              contents: classNames(
                JSON.stringify(`${COMPILED_NAMESPACE}:${path}.module.css`),
                root,
              ),
              loader: 'js',
            },
      );
    if (!postcss) return;
    build.onLoad({ filter: CSS }, async ({ path }) => {
      if (isOwn(path)) return undefined;
      return { contents: await compiled(path, root), loader: 'css' };
    });
    return;
  }
  const dev = import('./dev');
  build.onLoad({ filter: STYLESHEET }, async ({ path }) => {
    const { serveStyle } = await dev;
    if (isOwn(path)) {
      if (!isCssModule(path)) return undefined;
      return { contents: await serveStyle(path, root, () => asWritten(path)), loader: 'js' };
    }
    if (!(postcss || PREPROCESSED.test(path) || isCssModule(path))) return undefined;
    return { contents: await serveStyle(path, root), loader: 'js' };
  });
}

const stylesPlugin: BunPlugin = { name: 'soroe:styles', setup: setupStyles };

export default stylesPlugin;
