/**
 * Bun bundler plugin for Angular: makes the project's components, directives, pipes and services
 * ready for Angular's JIT compiler, which then compiles them in the browser (`@angular/compiler`).
 *
 * List it in the project's bunfig.toml; `soroe dev` (Bun's dev server) and `soroe build` both read
 * it from there:
 *
 * ```toml
 * [serve.static]
 * plugins = ["@soroe/soroe/plugins/angular"]
 * ```
 *
 * For each `.ts` file with an Angular decorator:
 *
 * - `input()`, `output()`, `model()`, `viewChild()`… get their decorators (angular/jit.ts);
 * - `templateUrl`, `styleUrl` and `styleUrls` become the files' text. Sass, Less and Stylus are
 *   compiled, and the project's PostCSS config applies, as for any stylesheet;
 * - decorators are compiled the way Angular expects (`experimentalDecorators`), whatever the
 *   project's tsconfig says, and the types of constructor parameters are kept for dependency
 *   injection (angular/ctorParameters.ts);
 * - with zone.js, `async` functions become ones it can follow (angular/zoneAsync.ts);
 * - components and directives get their docgen (angular/docgen.ts).
 *
 * Where the project's tsconfig sets `emitDecoratorMetadata`, the files with other decorators are
 * compiled here too, without it: Angular's CLI ignores the setting, and Bun would import types.
 */
import { dirname, resolve } from 'node:path';

import type { BunPlugin, PluginBuilder } from 'bun';

import { withoutBrandFields } from '../angular/brandFields';
import { angularDocgen } from '../angular/docgen';
import { jitSource, RESOURCE } from '../angular/jit';
import { angularProject, emitsMetadata } from '../angular/project';
import { asIs, hasAsync, lowerAsync } from '../angular/zoneAsync';
import { isDevServer, pluginRoot } from '../bundler/pluginRoot';
import { setupSingleCopy } from '../bundler/singleCopy';
import { hotStory } from '../indexer/storyHot';
import {
  resourceModule,
  resourceText,
  serveResource,
  type ResourceKind,
} from '../styles/angularResources';
import { setSassOptions } from '../styles/sass';

const NAMESPACE = 'soroe-angular';
const DECORATED = /@(?:Component|Directive|Pipe|Injectable|NgModule)\s*\(/u;
/** A decorator of any kind, at the start of a line. */
const ANY_DECORATOR = /^[ \t]*@[\w$]/mu;

/** Angular's own settings: legacy decorators, and fields set in the constructor (after its parameters). */
const transpiler = new Bun.Transpiler({
  loader: 'ts',
  // `implements OnInit`: an import only used as a type goes, as TypeScript drops it
  trimUnusedImports: true,
  tsconfig: {
    compilerOptions: {
      experimentalDecorators: true,
      // names types as values; ctorParameters.ts writes what injection needs
      emitDecoratorMetadata: false,
      useDefineForClassFields: false,
    },
  },
});

/** `template:./a.html` next to `importer` → its kind and its file. */
function resourceOf(resource: string, importer: string): { kind: ResourceKind; file: string } {
  const at = resource.indexOf(':');
  return {
    kind: resource.startsWith('template:') ? 'template' : 'style',
    file: resolve(dirname(importer), resource.slice(at + 1)),
  };
}

/** The module an Angular source file becomes. `read` is told each other file it was made from. */
export function compileAngular(
  source: string,
  path: string,
  specifiers?: ReadonlyMap<string, string>,
): string {
  const jit = jitSource(source, (resource) => specifiers?.get(resource) ?? RESOURCE + resource);
  // oxlint-disable-next-line node/no-sync -- 型を外すだけ。1 ファイルずつ同期で足りる
  const js = transpiler.transformSync(jit.code);
  return `${js}\n${angularDocgen(source, path, jit.classes)}`;
}

/** Registers the loaders for Angular sources and for the templates and styles they name. */
export function setupAngular(build: PluginBuilder): void {
  const root = pluginRoot(build);
  const dev = isDevServer(build);
  const { includePaths, zone, polyfills } = angularProject(root);
  // A polyfill of the project is, as a rule, the file that imports zone.js
  const zoned = zone || polyfills.length > 0;
  const lowering = zoned ? lowerAsync(root) : Promise.resolve(asIs);
  const metadata = emitsMetadata(root);
  if (includePaths.length > 0) setSassOptions(root, { loadPaths: includePaths });

  build.onLoad({ filter: /(?<!\.d)\.ts$/u }, async ({ path }) => {
    if (path.includes('/node_modules/')) return undefined;
    const written = await Bun.file(path).text();
    const source = withoutBrandFields(written);
    const lower = await lowering;
    const rewritten = source !== written || (zoned && hasAsync(source));
    if (!DECORATED.test(source)) {
      if (!rewritten && (!metadata || !ANY_DECORATOR.test(source))) return undefined;
      // oxlint-disable-next-line node/no-sync -- 型を外すだけ
      const contents = hotStory(lower(transpiler.transformSync(source)), path, source);
      return { contents, loader: 'ts' };
    }
    // The dev server gets each template and style as a module of its own, which is written anew
    // when its file changes; a build reads them through the loader below
    const specifiers = new Map<string, string>();
    if (dev) {
      await Promise.all(
        jitSource(source).resources.map(async (resource) => {
          const { kind, file } = resourceOf(resource, path);
          specifiers.set(resource, await serveResource(kind, file, root));
        }),
      );
    }
    return {
      contents: hotStory(lower(compileAngular(source, path, specifiers)), path, source),
      // no types are left, but Bun lets `export { SomeInterface } from './a'` pass only in TypeScript
      loader: 'ts',
    };
  });

  build.onResolve({ filter: new RegExp(`^${RESOURCE}`, 'u') }, ({ path, importer }) => {
    const { kind, file } = resourceOf(path.slice(RESOURCE.length), importer);
    return { path: `${kind}:${file}`, namespace: NAMESPACE };
  });
  build.onLoad({ filter: /.*/u, namespace: NAMESPACE }, async ({ path }) => {
    const { kind, file } = resourceOf(path, '/');
    const { text } = await resourceText(kind, file, root);
    return { contents: resourceModule(text), loader: 'js' };
  });
}

const angularPlugin: BunPlugin = {
  name: 'soroe:angular',
  setup(build) {
    // soroe's renderer and the project's components have to share one copy of Angular
    setupSingleCopy(build);
    setupAngular(build);
  },
};

export default angularPlugin;
