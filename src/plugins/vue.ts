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
 * become CSS modules of their own, so Bun bundles and hot-reloads them like any CSS. As with Vite,
 * `<style lang="scss">` (Sass, Less, Stylus) and the project's PostCSS config come before Vue's part.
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

import { cached } from '../bundler/compileCache';
import { pluginRoot } from '../bundler/pluginRoot';
import { packageDir } from '../bundler/singleCopy';
import { recordingReads } from '../docgen/declarations';
import { vueDocgen } from '../docgen/vue';
import { componentSteps } from './componentSteps';
import { scopeId, setupVueStyles, styleImports } from './vueStyles';

/**
 * Lets `defineProps<Props>()` use types imported from other files, as `@vitejs/plugin-vue` does.
 * Relative imports are read through this `fs`; for package imports the compiler also asks for the
 * project's own `typescript` (`registerTypeScript`).
 */
const SFC_FS = {
  fileExists: (file: string): boolean => {
    try {
      return statSync(file).isFile();
    } catch {
      return false; // also a path below a file: the search for tsconfig.json starts there
    }
  },
  readFile: (file: string): string | undefined => {
    try {
      return readFileSync(file, 'utf8').replace(/^\uFEFF/u, '');
    } catch {
      return undefined;
    }
  },
  realpath: (file: string): string => {
    try {
      return realpathSync(file);
    } catch {
      return file;
    }
  },
};
type TypeScript = ReturnType<Parameters<typeof registerTS>[0]>;
type SfcFs = typeof SFC_FS;

/** Project files the compiler read so far: its type cache is dropped for them before a recorded compile. */
const typeFiles = new Set<string>();

/**
 * `fs` that tells `read` of every file the compiler looks at. The compiler keeps the types it read
 * for the rest of the process; the project's are dropped first, so a compile reads (and reports)
 * all of them again.
 */
function recordingFs(
  read: (path: string) => void,
  compiler: { invalidateTypeCache: (file: string) => void },
): SfcFs {
  typeFiles.forEach((file) => {
    compiler.invalidateTypeCache(file);
  });
  const seen = (file: string): string => {
    // package types are left cached: they change only with the lockfile, which the cache key has
    if (!file.includes('/node_modules/')) typeFiles.add(file);
    read(file);
    return file;
  };
  return {
    fileExists: (file) => SFC_FS.fileExists(seen(file)),
    readFile: (file) => SFC_FS.readFile(seen(file)),
    realpath: SFC_FS.realpath,
  };
}

/**
 * The project's `typescript` at `path`. TypeScript 7 no longer has the API that the compiler finds
 * types with, so the compiler would stop at "ts2.findConfigFile is not a function".
 */
function typescriptApi(load: NodeJS.Require, path: string): object {
  const found: unknown = load(path);
  if (typeof found === 'object' && found !== null && 'findConfigFile' in found) return found;
  throw new Error(
    'TypeScript 7 has no API that Vue can find this type with. Install TypeScript 6 as `typescript`, and 7 beside it for `tsc`: bun add -d typescript@npm:@typescript/typescript6 @typescript/native@npm:typescript',
  );
}

let typescriptRegistered = false;

/**
 * Gives the compiler the project's `typescript` (as `vue/compiler-sfc` does). The compiler asks for
 * it at every imported type but uses it only for those of packages, and loading it takes longer
 * than building a small catalog: it is loaded when the compiler first reads something from it.
 */
function registerTypeScript(compiler: { registerTS: typeof registerTS }, from: string): void {
  if (typescriptRegistered) return;
  const load = createRequire(join(from, 'noop.js'));
  try {
    const path = load.resolve('typescript');
    const lazy: object = new Proxy(
      {},
      { get: (_target, key): unknown => Reflect.get(typescriptApi(load, path), key) },
    );
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- typescript そのものとして使われる Proxy
    compiler.registerTS(() => lazy as TypeScript);
    typescriptRegistered = true;
  } catch {
    // not installed (yet): looked up again for the next file
  }
}

/** Compiles one SFC. `source` lets a wrapping plugin (Nuxt's auto-imports) change it first. */
export async function compileSfc(
  path: string,
  source?: string,
  read?: (path: string) => void,
): Promise<{ code: string; ts: boolean }> {
  const compiler = await import('@vue/compiler-sfc');
  const { compileScript, compileTemplate, parse } = compiler;
  registerTypeScript(compiler, dirname(path));
  const fs = read === undefined ? SFC_FS : recordingFs(read, compiler);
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
      fs,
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
  const styles = styleImports(path, descriptor.styles);
  parts.unshift(...styles.imports);
  if (styles.modules !== undefined) parts.push(styles.modules);
  if (scoped) parts.push(`_sfc_main.__scopeId = ${JSON.stringify(`data-v-${id}`)};`);
  const docgen =
    descriptor.scriptSetup === null
      ? undefined
      : recordingReads(read ?? (() => undefined), () =>
          vueDocgen(
            descriptor.scriptSetup?.content ?? '',
            path,
            basename(path, '.vue'),
            descriptor.template?.content ?? '',
          ),
        );
  if (docgen !== undefined) parts.push(`_sfc_main.__docgenInfo = ${JSON.stringify(docgen)};`);
  parts.push(`_sfc_main.__file = ${JSON.stringify(basename(path))};`, 'export default _sfc_main;');
  return { code: parts.join('\n'), ts };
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
    const vite = componentSteps(root, path);
    const written = await Bun.file(path).text();
    const raw = (await vite.source?.(written, path)) ?? written;
    // a wrapping plugin's transform (Nuxt's auto-imports) reads more than this file: not cached
    if (transform !== undefined || finish !== undefined) {
      const sfc = await compileSfc(path, (await transform?.(raw, path)) ?? raw);
      const { ts } = sfc;
      const code = (await finish?.(sfc.code, path)) ?? sfc.code;
      return { contents: importFullBuild(code, fullBuild(root, path)), loader: ts ? 'ts' : 'js' };
    }
    const { version } = await import('@vue/compiler-sfc');
    const compiled = await cached(root, ['vue', version, path, raw], async (read) => {
      const { code, ts } = await compileSfc(path, raw, read);
      return { contents: importFullBuild(code, fullBuild(root, path)), loader: ts ? 'ts' : 'js' };
    });
    const contents = await vite.module?.(compiled.contents, path);
    return contents === undefined ? compiled : { ...compiled, contents };
  });
  setupVueStyles(build, root);
}

const vuePlugin: BunPlugin = {
  name: 'soroe:vue',
  setup: (build) => setupVue(build),
};

export default vuePlugin;
