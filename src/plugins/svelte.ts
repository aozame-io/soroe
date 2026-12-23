/**
 * Bun bundler plugin for Svelte 5: components (`.svelte`) and rune modules
 * (`.svelte.ts` / `.svelte.js`).
 *
 * List it in the project's bunfig.toml; `soroe dev` (Bun's dev server)
 * and `soroe build` both read it from there:
 *
 * ```toml
 * [serve.static]
 * plugins = ["@soroe/soroe/plugins/svelte"]
 * ```
 *
 * Story files written in Svelte (`*.stories.svelte`) become CSF modules (svelteCsf).
 *
 * `<script lang="ts">` is handled by the Svelte compiler itself. Component CSS is
 * injected by the component at runtime (`css: 'injected'`). As with `vite-plugin-svelte`, packages
 * resolve through their `svelte` export condition first (component libraries that ship only it).
 */
// oxlint-disable node/no-sync -- Bun の dev サーバーに渡すプラグインの onResolve は同期で答える
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import type { BunPlugin, PluginBuilder } from 'bun';

import { cached } from '../bundler/compileCache';
import { isDevServer, pluginRoot } from '../bundler/pluginRoot';
import { packageDir, resolveExports, setupSingleCopy } from '../bundler/singleCopy';
import { recordingReads } from '../docgen/declarations';
import { svelteDocgen } from '../docgen/svelte';
import { svelteInfo } from '../docgen/svelteInfo';
import { isRecord } from '../guards';
import { hotStory } from '../indexer/storyHot';
import { compileSource, type Style } from '../styles/compile';
import { inlineAssets, serveStyle } from '../styles/dev';
import { styleBlockSource } from '../styles/languages';
import { hasStyleSteps } from '../styles/postcssConfig';
import { compileSvelteStories, isStoriesFile } from '../svelteCsf/compile';
import { directImports } from './barrelImports';
import { componentSteps } from './componentSteps';

const transpiler = new Bun.Transpiler({ loader: 'ts' });

const BARE = /^(?<name>(?:@[\w-][\w.-]*\/)?[\w-][\w.-]*)(?<sub>\/.*)?$/u;
/** The conditions `vite-plugin-svelte` resolves with in the browser. */
const SVELTE_CONDITIONS = ['svelte', 'browser', 'import', 'module', 'default'];
const exportsCache = new Map<string, unknown>();

function exportsOf(dir: string): unknown {
  if (!exportsCache.has(dir)) {
    const manifest: unknown = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    exportsCache.set(dir, isRecord(manifest) ? manifest['exports'] : undefined);
  }
  return exportsCache.get(dir);
}

/** True if `target` (an `exports` entry) offers the `svelte` condition anywhere. */
function hasSvelteCondition(target: unknown): boolean {
  if (Array.isArray(target)) return target.some(hasSvelteCondition);
  return isRecord(target) && ('svelte' in target || Object.values(target).some(hasSvelteCondition));
}

/** `pkg/sub` → the file its `svelte` export condition points at, if it has one. */
export function svelteExport(path: string, importer: string): string | undefined {
  const { name, sub = '' } = BARE.exec(path)?.groups ?? {};
  if (name === undefined || importer === '') return undefined;
  const dir = packageDir(name, dirname(importer));
  if (dir === undefined) return undefined;
  const exports = exportsOf(dir);
  const entry = isRecord(exports) && `.${sub}` in exports ? exports[`.${sub}`] : exports;
  if (!hasSvelteCondition(entry) && !(isRecord(exports) && hasSvelteCondition(exports)))
    return undefined;
  const target = resolveExports(exports, `.${sub}`, SVELTE_CONDITIONS);
  return target === undefined ? undefined : join(dir, target);
}

/**
 * The compiled component with its docgen as `__docgenInfo` (as Vue components have). Packages'
 * components go without: a barrel of icons would carry thousands of tables no page shows.
 */
function withDocgen(
  code: string,
  source: string,
  path: string,
  read: (path: string) => void,
): string {
  const component = /\bexport default function (?<name>[\w$]+)/u.exec(code)?.groups?.['name'];
  if (component === undefined || path.includes('/node_modules/')) return code;
  const info = recordingReads(read, () =>
    svelteInfo(svelteDocgen(source, path, basename(path, '.svelte'))),
  );
  return info === undefined
    ? code
    : `${code}\n${component}.__docgenInfo = ${JSON.stringify(info)};\n`;
}

/** Svelte's own hash function is not enough here: the CSS decides, not only the file name. */
const hashOfCss = ({ css, filename }: { css: string; filename: string }): string =>
  `svelte-${Bun.hash(`${filename}\0${css}`).toString(36)}`;

/**
 * Svelte puts the scoping class only on elements the CSS selects. With a rule for every element, the
 * component's code stays right when a changed partial selects others.
 */
const withEveryElement = (source: string): string =>
  source.replace(/<\/style\s*>(?![\s\S]*<\/style\s*>)/u, '\n*{}</style>');

type Styled = { code: string; style: Style };

/**
 * The source with its `<style>` as plain CSS: compiled from `lang` (Sass, Less, Stylus), then
 * through the project's PostCSS config, as with `vitePreprocess()`. Other `lang`s are left alone.
 * The CSS ends up in the component's code, so the files it names go with it.
 */
async function preprocessStyle(source: string, path: string, root: string): Promise<Styled> {
  let style: Style = { css: '', files: [], dirs: [] };
  if (!/<style[\s>]/u.test(source)) return { code: source, style };
  const plain = !/<style\s[^>]*\blang\b/u.test(source) && !source.includes('url(');
  if (plain && !hasStyleSteps(root)) return { code: source, style };
  const { preprocess } = await import('svelte/compiler');
  const { code } = await preprocess(
    source,
    {
      style: async ({ content, attributes }) => {
        const { lang } = attributes;
        const block = styleBlockSource(path, content, typeof lang === 'string' ? lang : undefined);
        if (block === undefined) return undefined;
        style = await compileSource(block, root);
        return { code: await inlineAssets(style.css, dirname(path)) };
      },
    },
    { filename: path },
  );
  return { code, style };
}

/** Registers the `.svelte` / `.svelte.ts` loaders (also used by the SvelteKit plugin). */
export function setupSvelte(build: PluginBuilder): void {
  // Every bare import of the build comes here: answers are kept per importing folder
  const resolved = new Map<string, string | undefined>();
  const svelteFile = (path: string, importer: string): string | undefined => {
    const key = `${path}\0${dirname(importer)}`;
    if (!resolved.has(key)) resolved.set(key, svelteExport(path, importer));
    return resolved.get(key);
  };
  build.onResolve({ filter: BARE }, ({ path, importer }) => {
    const file = svelteFile(path, importer);
    return file === undefined ? undefined : { path: file };
  });
  const root = pluginRoot(build);
  const dev = isDevServer(build);

  /** The component's module; `external`: its CSS comes back beside the code, not in it. */
  const compileFile = async (
    path: string,
    source: string,
    external = false,
  ): Promise<{ js: string; css: string }> => {
    // oxlint-disable-next-line typescript/no-deprecated -- 呼ぶのは modernAst: true の版。重なった宣言の 1 つが非推奨なだけ
    const { compile, parse, VERSION } = await import('svelte/compiler');
    let styles = '';
    const js = (code: string): string => {
      const result = compile(code, {
        filename: path,
        generate: 'client',
        css: external ? 'external' : 'injected',
        modernAst: true,
        // Svelte adds a component's CSS to the page once per hash, by default that of the file name:
        // on the dev server the hash follows the CSS, so that an edited style shows
        ...(dev && !external ? { cssHash: hashOfCss } : {}),
      });
      styles = result.css?.code ?? '';
      return directImports(result.js.code, (spec) => svelteFile(spec, path));
    };
    const compiled = (read: (file: string) => void): string =>
      isStoriesFile(path)
        ? compileSvelteStories(source, path, parse, js)
        : withDocgen(js(source), source, path, read);
    if (external) return { js: compiled(() => undefined), css: styles };
    const { contents } = await cached(
      root,
      ['svelte+docgen', VERSION, path, source, String(dev)],
      (read) => ({ contents: compiled(read), loader: 'js' }),
    );
    return { js: contents, css: '' };
  };

  build.onLoad({ filter: /\.svelte$/u }, async ({ path }) => {
    const vite = componentSteps(root, path);
    const finish = async (js: string): Promise<string> =>
      hotStory((await vite.module?.(js, path)) ?? js, path);
    const load = async (): Promise<Styled> => {
      const written = await Bun.file(path).text();
      return preprocessStyle((await vite.source?.(written, path)) ?? written, path, root);
    };
    const first = await load();
    const { files, dirs } = first.style;
    if (!dev || files.length + dirs.length === 0) {
      const { js } = await compileFile(path, first.code);
      return { contents: await finish(js), loader: 'js' };
    }
    // Made from other files too (a Sass partial): the CSS is a module of its own, which is written
    // again when one of them changes
    const { js } = await compileFile(path, withEveryElement(first.code), true);
    const style = await serveStyle(path, root, async () => {
      const latest = await load();
      const { css } = await compileFile(path, withEveryElement(latest.code), true);
      return { ...latest.style, css };
    });
    return { contents: `${await finish(js)}\n${style}`, loader: 'js' };
  });
  build.onLoad({ filter: /\.svelte\.[jt]s$/u }, async ({ path }) => {
    const source = await Bun.file(path).text();
    const { compileModule, VERSION } = await import('svelte/compiler');
    return cached(root, ['svelte-module', VERSION, path, source], async () => {
      const js = path.endsWith('.ts') ? await transpiler.transform(source) : source;
      const result = compileModule(js, { filename: path, generate: 'client' });
      return {
        contents: directImports(result.js.code, (spec) => svelteFile(spec, path)),
        loader: 'js',
      };
    });
  });
}

const sveltePlugin: BunPlugin = {
  name: 'soroe:svelte',
  setup(build) {
    // soroe's own Svelte components (svelteCsf) use the project's copy of svelte
    setupSingleCopy(build);
    setupSvelte(build);
  },
};

export default sveltePlugin;
