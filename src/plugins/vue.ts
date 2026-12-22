/**
 * Bun bundler plugin for Vue single-file components (`.vue`).
 *
 * List it in the project's bunfig.toml; `soroe dev` (Bun's dev server)
 * and `soroe build` both read it from there:
 *
 * ```toml
 * [serve.static]
 * plugins = ["@soroe/soroe/plugins/vue"]
 * ```
 *
 * `<script setup>`, `<script lang="ts">` and `<style scoped>` are supported. Styles
 * become CSS modules of their own, so Bun bundles and hot-reloads them like any CSS.
 *
 * As in Storybook's Vue builders, `vue` resolves to Vue's full build (runtime + template compiler),
 * so stories and decorators can return `{ components, setup, template: '...' }`.
 */
// oxlint-disable node/no-sync -- Bun の dev サーバーに渡すプラグインの onResolve は同期で答える
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';

import type { BindingMetadata, registerTS } from '@vue/compiler-sfc';
import type { BunPlugin, PluginBuilder } from 'bun';

import { cached } from '../compileCache';
import { recordingReads } from '../docgen/declarations';
import { vueDocgen } from '../docgen/vue';
import { pluginRoot } from '../frameworks/pluginRoot';
import { packageDir } from '../frameworks/singleCopy';

const STYLE_NAMESPACE = 'soroe-vue-style';
const STYLE_PREFIX = 'vue-style:';

/** Short, stable id per file: Vue uses it for scoped CSS (`data-v-<id>`). */
function scopeId(path: string): string {
  return Bun.hash(path).toString(36).slice(0, 8);
}

/**
 * Lets `defineProps<Props>()` use types imported from other files, as `@vitejs/plugin-vue` does.
 * With the project's own `typescript` (registered the way `vue/compiler-sfc` does) the compiler
 * resolves package imports too; without it, relative imports are still read through this `fs`.
 */
const SFC_FS = {
  fileExists: (file: string): boolean =>
    statSync(file, { throwIfNoEntry: false })?.isFile() === true,
  readFile: (file: string): string | undefined => {
    try {
      return readFileSync(file, 'utf8');
    } catch {
      return undefined;
    }
  },
  realpath: (file: string): string => realpathSync(file),
};
let typescriptRegistered = false;
type TypeScript = ReturnType<Parameters<typeof registerTS>[0]>;
type SfcFs = typeof SFC_FS;
/** The registered `typescript`'s `sys` (what the compiler reads files through when it has one). */
let typescriptSys: SfcFs | undefined;

/** Project files the compiler read so far: its type cache is dropped for them before a recorded compile. */
const typeFiles = new Set<string>();

/**
 * `fs` that tells `read` of every file the compiler looks at. The compiler keeps the types it read
 * for the rest of the process; the project's are dropped first, so a compile reads (and reports)
 * all of them again.
 */
function recordingFs(
  base: SfcFs | undefined,
  read: (path: string) => void,
  compiler: { invalidateTypeCache: (file: string) => void },
): SfcFs | undefined {
  if (base === undefined) return undefined;
  for (const file of typeFiles) compiler.invalidateTypeCache(file);
  const seen = (file: string): string => {
    // package types are left cached: they change only with the lockfile, which the cache key has
    if (!file.includes('/node_modules/')) typeFiles.add(file);
    read(file);
    return file;
  };
  return {
    fileExists: (file) => base.fileExists(seen(file)),
    readFile: (file) => base.readFile(seen(file)),
    realpath: (file) => base.realpath(file),
  };
}

function registerTypeScript(compiler: { registerTS: typeof registerTS }, from: string): boolean {
  if (typescriptRegistered) return true;
  const load = createRequire(join(from, 'noop.js'));
  try {
    const path = load.resolve('typescript');
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- require() は any。vue/compiler-sfc も同じく typescript を require して渡す
    const ts = load(path) as TypeScript;
    compiler.registerTS(() => ts);
    typescriptSys = {
      fileExists: (file) => ts.sys.fileExists(file),
      readFile: (file) => ts.sys.readFile(file),
      realpath: (file) => ts.sys.realpath?.(file) ?? file,
    };
    typescriptRegistered = true;
  } catch {
    // not installed (yet): looked up again for the next file
  }
  return typescriptRegistered;
}

/** Compiles one SFC. `source` lets a wrapping plugin (Nuxt's auto-imports) change it first. */
export async function compileSfc(
  path: string,
  source?: string,
  read?: (path: string) => void,
): Promise<{ code: string; ts: boolean }> {
  const compiler = await import('@vue/compiler-sfc');
  const { compileScript, compileTemplate, parse } = compiler;
  // typescript's own `sys` is the fs when it is there: its module resolution needs more than SFC_FS
  const base = registerTypeScript(compiler, dirname(path)) ? typescriptSys : SFC_FS;
  const fs =
    read === undefined ? (base === SFC_FS ? SFC_FS : undefined) : recordingFs(base, read, compiler);
  const text = source ?? (await Bun.file(path).text());
  // No source maps: the parts are joined into one module, and Bun maps the result
  const { descriptor, errors } = parse(text, { filename: path, sourceMap: false });
  if (errors.length > 0) throw new AggregateError(errors, `vue plugin: cannot parse ${path}`);

  const id = scopeId(path);
  const scoped = descriptor.styles.some((s) => s.scoped === true);
  const script = descriptor.script ?? descriptor.scriptSetup;
  const ts = [descriptor.script?.lang, descriptor.scriptSetup?.lang].some(
    (lang) => lang === 'ts' || lang === 'tsx',
  );

  const parts: string[] = [];
  let bindings: BindingMetadata | undefined;
  if (script === null) {
    parts.push('const _sfc_main = {};');
  } else {
    const compiled = compileScript(descriptor, {
      id,
      genDefaultAs: '_sfc_main',
      sourceMap: false,
      templateOptions: { compilerOptions: { sourceMap: false } },
      ...(fs === undefined ? {} : { fs }),
      // With <script setup> the template is compiled into setup() itself
      inlineTemplate: descriptor.scriptSetup !== null,
    });
    parts.push(compiled.content);
    ({ bindings } = compiled);
  }
  if (descriptor.template !== null && descriptor.scriptSetup === null) {
    const template = compileTemplate({
      source: descriptor.template.content,
      filename: path,
      id,
      scoped,
      compilerOptions: {
        isTS: ts,
        sourceMap: false,
        ...(bindings === undefined ? {} : { bindingMetadata: bindings }),
      },
    });
    if (template.errors.length > 0)
      throw new AggregateError(
        template.errors,
        `vue plugin: cannot compile the template of ${path}`,
      );
    parts.push(
      template.code.replace(/\nexport function render\(/u, '\nfunction _sfc_render('),
      '_sfc_main.render = _sfc_render;',
    );
  }
  descriptor.styles.forEach((_, i) => {
    parts.unshift(`import ${JSON.stringify(`${STYLE_PREFIX}${path}?${i}`)};`);
  });
  if (scoped) parts.push(`_sfc_main.__scopeId = ${JSON.stringify(`data-v-${id}`)};`);
  const docgen =
    descriptor.scriptSetup === null
      ? undefined
      : recordingReads(read ?? (() => undefined), () =>
          vueDocgen(descriptor.scriptSetup?.content ?? '', path, basename(path, '.vue')),
        );
  if (docgen !== undefined) parts.push(`_sfc_main.__docgenInfo = ${JSON.stringify(docgen)};`);
  parts.push(`_sfc_main.__file = ${JSON.stringify(basename(path))};`, 'export default _sfc_main;');
  return { code: parts.join('\n'), ts };
}

async function compileSfcStyle(path: string, index: number): Promise<string> {
  const { compileStyle, parse } = await import('@vue/compiler-sfc');
  const { descriptor } = parse(await Bun.file(path).text(), { filename: path });
  const style = descriptor.styles[index];
  if (style === undefined) return '';
  if (style.lang !== undefined && style.lang !== 'css')
    throw new Error(`vue plugin: <style lang="${style.lang}"> is not supported (${path})`);
  const result = compileStyle({
    source: style.content,
    filename: path,
    id: `data-v-${scopeId(path)}`,
    scoped: style.scoped === true,
  });
  if (result.errors.length > 0)
    throw new AggregateError(result.errors, `vue plugin: cannot compile a style of ${path}`);
  return result.code;
}

/** The project's `vue/dist/vue.esm-bundler.js` (Vue's full build), if it has one. */
export function fullBuild(root: string, importer: string): string | undefined {
  const dir = packageDir('vue', root) ?? packageDir('vue', dirname(importer));
  const full = dir === undefined ? undefined : join(dir, 'dist', 'vue.esm-bundler.js');
  return full !== undefined && existsSync(full) ? full : undefined;
}

/**
 * `vue` → the project's full build, for every importer, so soroe's renderer and the stories
 * share it. Register it before other `vue` resolvers.
 */
export function setupVueFullBuild(build: PluginBuilder): void {
  const root = pluginRoot(build);
  build.onResolve({ filter: /^vue$/u }, ({ importer }) => {
    const full = fullBuild(root, importer);
    return full === undefined ? undefined : { path: full };
  });
}

/**
 * The compiled SFC imports Vue's full build by path rather than through the resolver above: Bun's
 * dev server sends a module a plugin resolved again with every hot update of its importer, and a
 * page that receives Vue itself again reloads instead of updating (most of the update's time).
 */
function importFullBuild(code: string, full: string | undefined): string {
  return full === undefined
    ? code
    : code.replaceAll(/(?<head>from\s*)(?<q>["'])vue\k<q>/gu, `$<head>${JSON.stringify(full)}`);
}

/**
 * Registers the `.vue` loader; `transform` may rewrite each file's source before compiling, and
 * `finish` the compiled module.
 */
export function setupVue(
  build: PluginBuilder,
  transform?: (source: string, path: string) => string | Promise<string>,
  finish?: (code: string, path: string) => string | Promise<string>,
): void {
  setupVueFullBuild(build);
  const root = pluginRoot(build);
  build.onLoad({ filter: /\.vue$/u }, async ({ path }) => {
    const raw = await Bun.file(path).text();
    // a wrapping plugin's transform (Nuxt's auto-imports) reads more than this file: not cached
    if (transform !== undefined || finish !== undefined) {
      const sfc = await compileSfc(path, (await transform?.(raw, path)) ?? raw);
      const { ts } = sfc;
      const code = (await finish?.(sfc.code, path)) ?? sfc.code;
      return { contents: importFullBuild(code, fullBuild(root, path)), loader: ts ? 'ts' : 'js' };
    }
    const { version } = await import('@vue/compiler-sfc');
    return cached(root, ['vue', version, path, raw], async (read) => {
      const { code, ts } = await compileSfc(path, raw, read);
      return { contents: importFullBuild(code, fullBuild(root, path)), loader: ts ? 'ts' : 'js' };
    });
  });
  build.onResolve({ filter: new RegExp(`^${STYLE_PREFIX}`, 'u') }, ({ path }) => ({
    path: path.slice(STYLE_PREFIX.length),
    namespace: STYLE_NAMESPACE,
  }));
  build.onLoad({ filter: /.*/u, namespace: STYLE_NAMESPACE }, async ({ path }) => {
    const [file = '', index = '0'] = path.split('?');
    const { version } = await import('@vue/compiler-sfc');
    return cached(root, ['vue-style', version, path, await Bun.file(file).text()], async () => ({
      contents: await compileSfcStyle(file, Number(index)),
      loader: 'css',
    }));
  });
}

const vuePlugin: BunPlugin = {
  name: 'soroe:vue',
  setup: (build) => setupVue(build),
};

export default vuePlugin;
