/**
 * Compiles the editor for each framework, and its CSS once for all, in the same shape as `@soroe/ui`
 * (../ui/build.ts, which says why): `bun packages/diagram/build.ts <folder>` writes
 *
 * - `preact/`, `react/`, `hono/`: a script for each source file, which imports its own CSS from `styles/`
 * - `preact.server.js`, `react.server.js`, `hono.server.js`: everything in one file, for what runs it
 *   without a bundler. In hono's, `DiagramStyles` draws the CSS
 * - `styles.css`: all the CSS in one file, to link by hand
 * - `math/`: the formulas, the same for every framework. MathJax stays an import: only an app with formulas installs it
 *
 * The framework and `@soroe/ui` stay imports: the app brings them, and the editor reads the locale from
 * the same provider as the app's other components. The few icons of the bar are put in, as `@soroe/ui`
 * does with its own.
 */
import { basename, join } from 'node:path';

import type { BunPlugin } from 'bun';

import { fixNames, FRAMEWORKS, SOURCES, type Framework } from '../ui/build';

/** How the CSS gets to the page: the editor imports its own, `DiagramStyles` draws it all, or neither. */
type Styles = 'import' | 'component' | 'none';

const SRC = join(import.meta.dir, 'src');

const compiled = (framework: Framework, styles: Styles, allCss: string): BunPlugin => ({
  name: 'compiled-diagram',
  setup(build) {
    build.onResolve({ filter: /^#jsx\/./u }, ({ path }) => ({
      path: path.replace('#jsx', SOURCES[framework]),
      external: true,
    }));
    build.onResolve({ filter: /^#soroe-ui$/u }, () => ({
      path: `@soroe/ui/${framework}`,
      external: true,
    }));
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
    build.onLoad({ filter: /\/diagramStylesText\.ts$/u }, () => ({
      contents: `export const diagramStylesText = ${JSON.stringify(styles === 'component' ? allCss : '')};`,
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

async function buildMath(write: (path: string, text: string) => Promise<number>): Promise<void> {
  const files = await outputs({
    // What loads it, and what is loaded only then
    entrypoints: ['mathjax.ts', 'mathjaxFormulas.ts'].map((file) => join(SRC, 'math', file)),
    external: ['mathjax-full/*'],
    splitting: true,
    naming: '[name].[ext]',
  });
  await Promise.all(Array.from(files, ([name, js]) => write(`math/${name}`, js)));
}

export async function buildDiagram(outdir: string): Promise<void> {
  const write = (path: string, text: string): Promise<number> =>
    Bun.write(join(outdir, path), text);
  const [css, parts] = await Promise.all([pieces(), find('*.tsx')]);
  // What index.ts passes on that is no component: an app may read and write files without the editor
  const sources = [
    ...parts,
    'model.ts',
    'draw/png.ts',
    'draw/svg.ts',
    'file/error.ts',
    'file/library.ts',
    'file/open.ts',
    'file/read.ts',
    'file/write.ts',
    'written/written.ts',
  ];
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
  // The editor keeps its state and paints in the browser: in a React framework with server components,
  // it is for the browser
  const components = new Set(parts.map((path) => `${basename(path, '.tsx')}.js`));
  const marked = (framework: Framework, name: string, js: string): string =>
    framework === 'react' && components.has(name) ? `'use client';\n${js}` : js;
  await Promise.all([
    buildMath(write),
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
  if (outdir === undefined) throw new Error('usage: bun packages/diagram/build.ts <folder>');
  await buildDiagram(outdir);
}
