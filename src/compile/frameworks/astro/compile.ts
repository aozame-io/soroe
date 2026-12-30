/**
 * What the server does when it imports the files of an Astro project: `.astro` is compiled with
 * `@astrojs/compiler` (its `<style>` through Sass, Less or Stylus and the project's PostCSS), the
 * framework components it uses are compiled for the server, and Astro's own modules (`astro:assets`,
 * `astro:transitions`, `astro:components`) are found. Registered once per process.
 */
import { dirname, sep } from 'node:path';

import { ownPath } from '../../../shared/ownPaths';
import { compileSource } from '../../styles/compile';
import { blockLanguage, STYLESHEET } from '../../styles/languages';
import { compileSvelteIsland, compileVueIsland } from './islands';
import { definedNames, siteVite } from './siteConfig';

/** The CSS of each compiled file, and when it was read (a later change compiles it again). */
export const css = new Map<string, string[]>();
export const mtimes = new Map<string, number>();

/**
 * `@astrojs/compiler`. Astro itself no longer brings it (Astro 7 compiles with
 * `@astrojs/compiler-rs`), so a project that only has `astro` gets told what to install.
 */
export async function astroCompiler<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    throw new Error(
      'Stories of .astro files need the package @astrojs/compiler, which Astro does not install. Add it with "bun add -d @astrojs/compiler".',
      { cause: error },
    );
  }
}

/** Astro's modules that work without a site around them, written as Astro's own plugins write them. */
const MODULES: Record<string, string> = {
  'astro:components': `export * from "astro/components";`,
  'astro:transitions': `export * from "astro/virtual-modules/transitions.js";
export { default as ClientRouter } from "astro/components/ClientRouter.astro";`,
  'astro:prefetch': `export * from "astro/virtual-modules/prefetch.js";`,
  'astro:middleware': `export * from "astro/virtual-modules/middleware.js";`,
};

/** The code of an `astro:*` module; an error for those that only a whole site can give. */
function astroModule(name: string): string {
  const code = MODULES[name];
  if (code === undefined)
    throw new Error(
      `"${name}" needs the whole Astro site and is not available in the catalog. Pass what it gives to the component as props, or mock the module that reads it.`,
    );
  return code;
}

const isOwnFile = (path: string, root: string): boolean =>
  path.startsWith(root + sep) && !path.includes(`${sep}node_modules${sep}`);

/** An `.astro` file as a module for the server; its CSS goes to {@link css}. */
export async function compileAstro(path: string, root: string): Promise<string> {
  const { transform } = await astroCompiler(() => import('@astrojs/compiler'));
  const result = await transform(await Bun.file(path).text(), {
    filename: path,
    internalURL: 'astro/runtime/server/index.js',
    resolvePath: (s) => Promise.resolve(s),
    preprocessStyle: async (source, attrs) => {
      const lang = blockLanguage(attrs['lang']);
      if (lang === undefined)
        return { error: `<style lang="${String(attrs['lang'])}"> is not supported` };
      try {
        const style = await compileSource({ file: path, source, lang }, root);
        return { code: style.css };
      } catch (error) {
        return { error: error instanceof Error ? error.message : String(error) };
      }
    },
  });
  const errors = result.diagnostics.filter(
    (d) => (d.severity as number) === 1 /* DiagnosticSeverity.Error */,
  );
  if (errors.length > 0) throw new Error(`${path}: ${errors.map((d) => d.text).join('\n')}`);
  const failed = result.styleError.filter((text) => text !== '');
  if (failed.length > 0) throw new Error(`${path}: ${failed.join('\n')}`);
  css.set(path, result.css);
  const defined = isOwnFile(path, root) ? definedNames(await siteVite(root)) : '';
  // Tag the component with its file so prerendering can name it like the browser does
  const code = result.code.replace(
    /^export default (\$\$\w+);$/mu,
    (_, name: string) =>
      `${name}[Symbol.for('soroe.astro.file')] = ${JSON.stringify(path)};\nexport default ${name};`,
  );
  return defined === '' ? code : `${defined}\n${code}`;
}

type Resolved = { path: string; namespace?: string };
type Loaded = { contents: string; loader: 'js' | 'ts'; resolveDir?: string };
type Hooks = {
  resolve: [filter: RegExp, hook: (path: string) => Resolved][];
  load: [
    filter: RegExp,
    namespace: string | undefined,
    hook: (path: string) => Loaded | undefined | Promise<Loaded>,
  ][];
};

async function island(path: string, compile: typeof compileVueIsland): Promise<Loaded> {
  mtimes.set(path, Bun.file(path).lastModified);
  const compiled = await compile(path);
  css.set(path, compiled.css);
  return { contents: compiled.code, loader: compiled.loader };
}

/** What the server does with the project's files when it imports them (see {@link register}). */
export function serverHooks(root: string): Hooks {
  return {
    resolve: [
      [
        /^astro:/u,
        (path) => {
          if (path === 'astro:assets')
            return { path: ownPath('#internal/compile/frameworks/astro/mocks/assets') };
          astroModule(path);
          return { path, namespace: 'soroe-astro-module' };
        },
      ],
      // What an integration reads from the site's config (the `appEntrypoint` of @astrojs/vue): none here
      [/^virtual:astro:app-entrypoint/u, (path) => ({ path, namespace: 'soroe-astro-none' })],
    ],
    load: [
      [
        /.*/u,
        'soroe-astro-module',
        (path) => ({ contents: astroModule(path), loader: 'js', resolveDir: root }),
      ],
      [/.*/u, 'soroe-astro-none', () => ({ contents: 'export default undefined;', loader: 'js' })],
      [
        /\.astro$/u,
        undefined,
        async (path) => {
          mtimes.set(path, Bun.file(path).lastModified);
          return {
            contents: await compileAstro(path, root),
            loader: 'ts',
            resolveDir: dirname(path),
          };
        },
      ],
      [/\.svelte$/u, undefined, (path) => island(path, compileSvelteIsland)],
      [/\.vue$/u, undefined, (path) => island(path, compileVueIsland)],
      // A stylesheet imported by the frontmatter is for the page: the browser gets it with the story
      [
        STYLESHEET,
        undefined,
        (path) => (isOwnFile(path, root) ? { contents: '', loader: 'js' } : undefined),
      ],
    ],
  };
}

let registered = false;

/** Compiles the project's files when the server imports them. */
export function register(root: string): void {
  if (registered) return;
  registered = true;
  const hooks = serverHooks(root);
  Bun.plugin({
    name: 'soroe:astro-server',
    setup(build) {
      hooks.resolve.forEach(([filter, hook]) => {
        build.onResolve({ filter }, ({ path }) => hook(path));
      });
      hooks.load.forEach(([filter, namespace, hook]) => {
        build.onLoad(namespace === undefined ? { filter } : { filter, namespace }, ({ path }) =>
          hook(path),
        );
      });
    },
  });
}
