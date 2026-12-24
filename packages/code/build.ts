/**
 * Compiles the viewer for each framework, and its CSS once for all, in the same shape as `@soroe/ui`
 * (../ui/build.ts, which says why): `bun packages/code/build.ts <folder>` writes
 *
 * - `preact/`, `react/`, `hono/`: a script for each source file, which imports its own CSS from `styles/`
 * - `preact.server.js`, `react.server.js`, `hono.server.js`: everything in one file, for what runs it
 *   without a bundler. In hono's, `CodeStyles` draws the CSS
 * - `styles.css`: all the CSS in one file, to link by hand
 *
 * - `highlight/`: highlight.js, once for the three folders and the three files: `core.js`, and a script
 *   for each language, which the viewer fetches with an `import()` when a text in it shows
 *
 * What draws comments (`notedCode.js`, `notedDiff.js`) is fetched like a language, by an app that has some.
 *
 * The framework and `@soroe/ui` stay imports: the app brings them. The viewer reads the locale from the
 * same provider as the app's other components.
 */
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { BunPlugin } from 'bun';

import { fixNames, FRAMEWORKS, SOURCES, type Framework } from '../ui/build';
import { LANGUAGES } from './src/languages';

/** How the CSS gets to the page: the viewer imports its own, `CodeStyles` draws it all, or neither. */
type Styles = 'import' | 'component' | 'none';

const SRC = join(import.meta.dir, 'src');

const compiled = (framework: Framework, styles: Styles, allCss: string): BunPlugin => ({
  name: 'compiled-code',
  setup(build) {
    build.onResolve({ filter: /^#jsx\/./u }, ({ path }) => ({
      path: path.replace('#jsx', SOURCES[framework]),
      external: true,
    }));
    build.onResolve({ filter: /^#soroe-ui$/u }, () => ({
      path: `@soroe/ui/${framework}`,
      external: true,
    }));
    build.onResolve({ filter: /^highlight\.js\//u }, ({ path }) => ({
      path: `${styles === 'import' ? '..' : '.'}/highlight/${basename(path)}.js`,
      external: true,
    }));
    // What draws comments is a file of its own, which stays an `import()`: Bun would add addresses to load
    // before it, and these are wrong once the app's bundler has moved the files
    build.onResolve({ filter: /^\.\/noted(?:Code|Diff)$/u }, ({ path, kind }) =>
      styles === 'import' && kind === 'dynamic-import'
        ? { path: `${path}.js`, external: true }
        : undefined,
    );
    build.onResolve({ filter: /^\.\.\/styles\//u }, ({ path }) => ({ path, external: true }));
    build.onLoad({ filter: /\.module\.css$/u }, async ({ path }) => {
      const file = basename(path, '.module.css');
      const { names } = fixNames(file, await Bun.file(path).text());
      return {
        contents: [
          ...(styles === 'import' ? [`import '../styles/${file}.css';`] : []),
          `export default ${JSON.stringify(Object.fromEntries(names))};`,
        ].join('\n'),
        loader: 'js',
      };
    });
    build.onLoad({ filter: /\/codeStylesText\.ts$/u }, () => ({
      contents: `export const codeStylesText = ${JSON.stringify(styles === 'component' ? allCss : '')};`,
      loader: 'js',
    }));
  },
});

/** The files of a build: name → text. */
async function outputs(config: Bun.BuildConfig): Promise<Map<string, string>> {
  const { outputs: files } = await Bun.build(config);
  if (files.length === 0) throw new Error('nothing was built');
  return new Map(
    await Promise.all(
      files.map(async (file) => [basename(file.path), await file.text()] as [string, string]),
    ),
  );
}

const find = (glob: string): Promise<string[]> =>
  Array.fromAsync(new Bun.Glob(glob).scan({ cwd: SRC }));

/** In the layer of `@soroe/ui`, so the app's own CSS wins over both in the same way. */
const layer = (css: string): string => `@layer soroe {\n${css}\n}\n`;

/** Each CSS Module, with the class names it has in the package. */
async function pieces(): Promise<[name: string, css: string][]> {
  const files = await find('*.module.css');
  const modules = await Promise.all(
    files.map(async (path): Promise<[string, string]> => {
      const file = basename(path, '.module.css');
      return [file, fixNames(file, await Bun.file(join(SRC, path)).text()).css];
    }),
  );
  return modules.toSorted(([a], [b]) => (a < b ? -1 : 1));
}

const exportsOf = (js: string): string[] => new Bun.Transpiler({ loader: 'js' }).scan(js).exports;

/** index.js of the build that imports its CSS: only `export … from`, each part from its own file. */
function indexOf(files: ReadonlyMap<string, string>): string {
  const left = new Set(exportsOf(files.get('index.js') ?? ''));
  const lines: string[] = [];
  for (const [file, js] of files) {
    if (file === 'index.js' || file.startsWith('chunk-')) continue;
    const names = exportsOf(js).filter((name) => left.delete(name));
    if (names.length > 0) lines.push(`export { ${names.join(', ')} } from './${file}';`);
  }
  if (left.size > 0) throw new Error(`not in a file of its own: ${[...left].join(', ')}`);
  return `${lines.toSorted().join('\n')}\n`;
}

export async function buildCode(outdir: string): Promise<void> {
  const write = (path: string, text: string): Promise<number> =>
    Bun.write(join(outdir, path), text);
  const [css, parts] = await Promise.all([pieces(), find('*.tsx')]);
  // What index.ts passes on that is no component
  const sources = [...parts, 'languages.ts'];
  const allCss = layer(css.map(([, text]) => text).join('\n'));

  const compile = (
    framework: Framework,
    styles: Styles,
    ...files: string[]
  ): Promise<Map<string, string>> =>
    outputs({
      entrypoints: ['index.ts', ...files].map((file) => join(SRC, file)),
      external: [...FRAMEWORKS.flatMap((name) => [name, `${name}/*`]), '@soroe/ui', '@soroe/ui/*'],
      conditions: [framework],
      plugins: [compiled(framework, styles, allCss)],
      splitting: files.length > 0,
      naming: '[name].[ext]',
    });
  // The viewer keeps its state and paints in the browser: in a React framework with server components,
  // it is for the browser
  const components = new Set(parts.map((path) => `${basename(path, '.tsx')}.js`));
  const marked = (framework: Framework, name: string, js: string): string =>
    framework === 'react' && components.has(name) ? `'use client';\n${js}` : js;
  const highlight = await outputs({
    entrypoints: ['core', ...Object.keys(LANGUAGES).map((name) => `languages/${name}`)].map(
      (name) => fileURLToPath(import.meta.resolve(`highlight.js/lib/${name}`)),
    ),
    minify: true,
    naming: '[name].[ext]',
  });
  await Promise.all([
    ...Array.from(highlight, ([name, js]) => write(`highlight/${name}`, js)),
    write('styles.css', allCss),
    ...css.map(([name, text]) => write(`styles/${name}.css`, layer(text))),
    ...FRAMEWORKS.flatMap((framework) => [
      compile(framework, framework === 'hono' ? 'component' : 'none').then((files) =>
        write(`${framework}.server.js`, files.get('index.js') ?? ''),
      ),
      compile(framework, 'import', ...sources).then((files) =>
        Promise.all(
          Array.from(new Map([...files, ['index.js', indexOf(files)]]), ([name, js]) =>
            write(`${framework}/${name}`, marked(framework, name, js)),
          ),
        ),
      ),
    ]),
  ]);
}

if (import.meta.main) {
  const outdir = process.argv[2];
  if (outdir === undefined) throw new Error('usage: bun packages/code/build.ts <folder>');
  await buildCode(outdir);
}
