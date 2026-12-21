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
 * `<script lang="ts">` is handled by the Svelte compiler itself. Component CSS is
 * injected by the component at runtime (`css: 'injected'`). As with `vite-plugin-svelte`, packages
 * resolve through their `svelte` export condition first (component libraries that ship only it).
 *
 * Compiling is most of a Svelte build (an icon library alone can be 1,700 components), and a
 * component compiles alone: the output is kept in `node_modules/.cache/soroe/svelte`, keyed by the
 * compiler version, the file and its text, so the next build or dev start reuses it.
 */
// oxlint-disable node/no-sync -- Bun の dev サーバーに渡すプラグインの onResolve は同期で答える
import { readFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { BunPlugin, PluginBuilder } from 'bun';
import type { compileModule, VERSION } from 'svelte/compiler';

import { packageDir, resolveExports } from '../frameworks/singleCopy';
import { isRecord } from '../guards';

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

/** The parts of `svelte/compiler` used here (`compile` is typed at its call). */
type Compiler = {
  compile: (
    source: string,
    options: { filename: string; generate: 'client'; css: 'injected'; modernAst: true },
  ) => { js: { code: string } };
  compileModule: typeof compileModule;
  VERSION: typeof VERSION;
};

/**
 * `compile(source)` through the cache in `dir`. The key holds everything the output depends on:
 * the compiler version, what is compiled (`kind`, which fixes the options), the path (in the
 * output's file names) and the text.
 */
export async function cachedCompile(
  dir: string,
  key: readonly string[],
  compile: () => string,
): Promise<string> {
  const file = Bun.file(join(dir, `${Bun.hash(key.join('\0')).toString(36)}.js`));
  if (await file.exists()) return file.text();
  const code = compile();
  await mkdir(dir, { recursive: true });
  await Bun.write(file, code);
  return code;
}

/** Registers the `.svelte` / `.svelte.ts` loaders (also used by the SvelteKit plugin). */
export function setupSvelte(build: PluginBuilder, cacheDir = defaultCacheDir()): void {
  let compiler: Promise<Compiler> | undefined;
  const svelte = (): Promise<Compiler> => (compiler ??= import('svelte/compiler'));
  // Every bare import of the build comes here: answers are kept per importing folder
  const resolved = new Map<string, string | undefined>();
  build.onResolve({ filter: BARE }, ({ path, importer }) => {
    const key = `${path}\0${dirname(importer)}`;
    if (!resolved.has(key)) resolved.set(key, svelteExport(path, importer));
    const file = resolved.get(key);
    return file === undefined ? undefined : { path: file };
  });
  build.onLoad({ filter: /\.svelte$/u }, async ({ path }) => {
    const { compile, VERSION } = await svelte();
    const source = await Bun.file(path).text();
    const code = await cachedCompile(
      cacheDir,
      [VERSION, 'component', path, source],
      () =>
        compile(source, { filename: path, generate: 'client', css: 'injected', modernAst: true }).js
          .code,
    );
    return { contents: code, loader: 'js' };
  });
  build.onLoad({ filter: /\.svelte\.[jt]s$/u }, async ({ path }) => {
    const { compileModule, VERSION } = await svelte();
    const source = await Bun.file(path).text();
    const code = await cachedCompile(cacheDir, [VERSION, 'module', path, source], () => {
      const js = path.endsWith('.ts') ? transpiler.transformSync(source) : source;
      return compileModule(js, { filename: path, generate: 'client' }).js.code;
    });
    return { contents: code, loader: 'js' };
  });
}

/** soroe's cache folder of the project (`soroe dev` / `build` run in the project folder). */
function defaultCacheDir(): string {
  return join(process.cwd(), 'node_modules', '.cache', 'soroe', 'svelte');
}

const sveltePlugin: BunPlugin = { name: 'soroe:svelte', setup: setupSvelte };

export default sveltePlugin;
