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

import { cached } from '../compileCache';
import { recordingReads } from '../docgen/declarations';
import { svelteDocgen } from '../docgen/svelte';
import { svelteInfo } from '../docgen/svelteInfo';
import { pluginRoot } from '../frameworks/pluginRoot';
import { packageDir, resolveExports, setupSingleCopy } from '../frameworks/singleCopy';
import { isRecord } from '../guards';
import { hotStory } from '../storyHot';
import { compileSvelteStories, isStoriesFile } from '../svelteCsf/compile';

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

/** Registers the `.svelte` / `.svelte.ts` loaders (also used by the SvelteKit plugin). */
export function setupSvelte(build: PluginBuilder): void {
  // Every bare import of the build comes here: answers are kept per importing folder
  const resolved = new Map<string, string | undefined>();
  build.onResolve({ filter: BARE }, ({ path, importer }) => {
    const key = `${path}\0${dirname(importer)}`;
    if (!resolved.has(key)) resolved.set(key, svelteExport(path, importer));
    const file = resolved.get(key);
    return file === undefined ? undefined : { path: file };
  });
  const root = pluginRoot(build);
  build.onLoad({ filter: /\.svelte$/u }, async ({ path }) => {
    const source = await Bun.file(path).text();
    // oxlint-disable-next-line typescript/no-deprecated -- 呼ぶのは modernAst: true の版。重なった宣言の 1 つが非推奨なだけ
    const { compile, parse, VERSION } = await import('svelte/compiler');
    const js = (code: string): string =>
      compile(code, { filename: path, generate: 'client', css: 'injected', modernAst: true }).js
        .code;
    const compiled = await cached(root, ['svelte+docgen', VERSION, path, source], (read) => ({
      contents: isStoriesFile(path)
        ? compileSvelteStories(source, path, parse, js)
        : withDocgen(js(source), source, path, read),
      loader: 'js',
    }));
    return { ...compiled, contents: hotStory(compiled.contents, path) };
  });
  build.onLoad({ filter: /\.svelte\.[jt]s$/u }, async ({ path }) => {
    const source = await Bun.file(path).text();
    const { compileModule, VERSION } = await import('svelte/compiler');
    return cached(root, ['svelte-module', VERSION, path, source], async () => {
      const js = path.endsWith('.ts') ? await transpiler.transform(source) : source;
      const result = compileModule(js, { filename: path, generate: 'client' });
      return { contents: result.js.code, loader: 'js' };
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
