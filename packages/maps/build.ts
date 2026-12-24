/**
 * Compiles the map for each framework, and their CSS once for all, in the same shape as `@soroe/ui`
 * (../ui/build.ts, which says why): `bun packages/maps/build.ts <folder>` writes
 *
 * - `preact/`, `react/`, `hono/`: a script for each source file, which imports its own CSS from `styles/`
 * - `preact.server.js`, `react.server.js`, `hono.server.js`: everything in one file, for what runs it
 *   without a bundler. In hono's, `MapStyles` draws the CSS
 * - `styles.css`: all the CSS in one file, to link by hand
 * - `light.js`, `detailed.js`, `japan.js`, `france.js`…: the outlines of the world, and of the parts of
 *   one country. They are the same for every framework, so there is one copy of each: the scripts above import
 *   `light.js`, and an app imports the others when it wants them
 *
 * The framework and `@soroe/ui` stay imports: the app brings them, and the map read the locale from
 * the same provider as the app's other components.
 */
import { basename, join } from 'node:path';

import type { BunPlugin } from 'bun';

import { COUNTRIES } from '../../scripts/maps/countryList';
import { fixNames, FRAMEWORKS, SOURCES, type Framework } from '../ui/build';

/** How the CSS gets to the page: the map import theirs, `MapStyles` draws it all, or neither. */
type Styles = 'import' | 'component' | 'none';

const SRC = join(import.meta.dir, 'src');

/** The outlines by the name an app imports them by: the maps in each, the first with the name of its file. */
export const MAPS: Readonly<Record<string, readonly [string, ...string[]]>> = {
  light: ['light'],
  detailed: ['detailed'],
  japan: ['japan', 'japanWithNorthernTerritories'],
  ...Object.fromEntries(
    COUNTRIES.map(({ file, name, extra }) => [
      file,
      extra === undefined ? [name] : [name, extra.name],
    ]),
  ),
};
export const DATA = Object.keys(MAPS);

/**
 * `data` is where the outlines are, seen from the script that is written: beside it, or one folder up.
 */
const compiled = (
  framework: Framework,
  styles: Styles,
  allCss: string,
  data: string,
): BunPlugin => ({
  name: 'compiled-maps',
  setup(build) {
    build.onResolve({ filter: /^#jsx\/./u }, ({ path }) => ({
      path: path.replace('#jsx', SOURCES[framework]),
      external: true,
    }));
    build.onResolve({ filter: /^#soroe-ui$/u }, () => ({
      path: `@soroe/ui/${framework}`,
      external: true,
    }));
    build.onResolve({ filter: /\/data\/light$/u }, () => ({
      path: `${data}/light.js`,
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
    build.onLoad({ filter: /\/mapStylesText\.ts$/u }, () => ({
      contents: `export const mapStylesText = ${JSON.stringify(styles === 'component' ? allCss : '')};`,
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

/** index.js of the map that import their CSS: only `export … from`, each part from its own file. */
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

export async function buildMaps(outdir: string): Promise<void> {
  const write = (path: string, text: string): Promise<number> =>
    Bun.write(join(outdir, path), text);
  const [css, parts] = await Promise.all([pieces(), find('*.tsx')]);
  // What the index gives that is no component has a file of its own too
  const sources = [...parts, 'geo/codec.ts', 'geo/geoJson.ts', 'geo/northernTerritories.ts'];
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
      plugins: [compiled(framework, styles, allCss, files.length > 0 ? '..' : '.')],
      splitting: files.length > 0,
      naming: '[name].[ext]',
    });
  // The map reads the provider and listens for the pointer and the keys: in a React framework with server components,
  // they are for the browser
  const components = new Set(parts.map((path) => `${basename(path, '.tsx')}.js`));
  const marked = (framework: Framework, name: string, js: string): string =>
    framework === 'react' && components.has(name) ? `'use client';\n${js}` : js;
  await Promise.all([
    write('styles.css', allCss),
    ...Object.entries(MAPS).map(([name, [source]]) =>
      outputs({ entrypoints: [join(SRC, 'data', `${source}.ts`)], naming: '[name].[ext]' }).then(
        (files) => write(`${name}.js`, files.get(`${source}.js`) ?? ''),
      ),
    ),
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
  if (outdir === undefined) throw new Error('usage: bun packages/maps/build.ts <folder>');
  await buildMaps(outdir);
}
