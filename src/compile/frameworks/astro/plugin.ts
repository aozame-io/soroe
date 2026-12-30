/**
 * Bun bundler plugin for Astro projects. In the browser bundle an `.astro` import becomes a
 * small stand-in (`{ id, name }`); the dev server or the static build renders the component
 * on the server with Astro's Container API and the preview shows the HTML.
 *
 * ```toml
 * # bunfig.toml of the Astro project
 * [serve.static]
 * plugins = ["@soroe/soroe/astro/plugin"]
 * ```
 */
import { basename, dirname, relative } from 'node:path';

import type { BunPlugin } from 'bun';

import { setupSingleCopy } from '../../bundler/singleCopy';
import { STYLESHEET } from '../../styles/languages';
import { ASTRO_MARK, SAVES } from './key';

/** The id the server uses to find the file again: its path from the directory soroe runs in. */
export function astroId(path: string): string {
  return relative(process.cwd(), path).replaceAll('\\', '/');
}

const FRONTMATTER = /^\s*---\r?\n(?<code>[\s\S]*?)\r?\n---/u;
const transpiler = new Bun.Transpiler({ loader: 'ts' });

/**
 * What the frontmatter imports for the page: stylesheets (a global one, Tailwind's entry), and the
 * `.astro` components that may import more of them. The browser bundles them with the stand-in, so
 * the story looks as the page does.
 */
export function pageImports(source: string): string[] {
  const code = FRONTMATTER.exec(source)?.groups?.['code'];
  if (code === undefined) return [];
  try {
    return transpiler
      .scanImports(code)
      .map(({ path }) => path)
      .filter((path) => STYLESHEET.test(path) || (path.endsWith('.astro') && !isPackage(path)));
  } catch {
    return [];
  }
}

/** A bare name of a package (`astro/components/Code.astro`): its files are not the project's. */
const isPackage = (spec: string): boolean =>
  /^(?:@[\w.-]+\/)?[\w.-]+\//u.test(spec) && !spec.startsWith('.');

/** The module the browser gets in place of an `.astro` file (the server draws the real one). */
export function standIn(path: string, source: string): string {
  // The hash changes the module when the file changes, so the dev server hot-reloads the story
  const hash = Bun.hash(source).toString(36);
  const stub = { [ASTRO_MARK]: true, id: astroId(path), name: basename(path, '.astro'), hash };
  // Counted, so that a save of a component inside this one draws the story again too
  const count = `{ const k = Symbol.for(${JSON.stringify(SAVES)}); globalThis[k] = (globalThis[k] ?? 0) + 1; }`;
  const imports = pageImports(source).map((spec) => `import ${JSON.stringify(spec)};`);
  return [...imports, count, `export default ${JSON.stringify(stub)};`].join('\n');
}

const astroPlugin: BunPlugin = {
  name: 'soroe:astro',
  setup(build) {
    setupSingleCopy(build);
    build.onLoad({ filter: /\.astro$/u }, async ({ path }) => ({
      contents: standIn(path, await Bun.file(path).text()),
      loader: 'js',
      resolveDir: dirname(path),
    }));
  },
};

export default astroPlugin;
