/**
 * Compiles the JSX components for each framework, and their CSS once for all:
 * `bun packages/ui/build.ts <folder>` writes
 *
 * - `preact/`, `react/`, `hono/`: a script for each source file, which imports its own CSS from
 *   `styles/`. A bundler puts in the app the components it uses, and only their CSS
 * - `preact.server.js`, `react.server.js`, `hono.server.js`: all components in one file, for what runs
 *   them without a bundler and cannot import CSS, such as Node.js. In hono's, `UiProvider` draws all
 *   the CSS; Preact and React get theirs from the app's bundle for the browser
 * - `styles.css`: all the CSS in one file, to link by hand
 * - `frame.js`: the two ends of the link to a page in an iframe, without a framework and without CSS.
 *   The page inside takes it alone
 *
 * pack.ts says which of them an app gets.
 *
 * Class names are fixed here (`soroe-dialog-actions`), not hashed by the app's bundler: a page that
 * hono/jsx renders on the server has no bundler, only the stylesheet. The CSS is in a layer, so the
 * app's own CSS wins without fighting over specificity.
 */
import { basename, join } from 'node:path';

import type { BunPlugin } from 'bun';

/** The condition of `#jsx` in package.json → where the framework's JSX runtime is. */
export const SOURCES = { preact: 'preact', react: 'react', hono: 'hono/jsx' } as const;
export type Framework = keyof typeof SOURCES;
export const FRAMEWORKS = ['preact', 'react', 'hono'] as const satisfies Framework[];

/** `btn` in button.module.css → `soroe-button-btn`; the file's name is not said twice. */
export function fixedName(file: string, name: string): string {
  return name === file || name.startsWith(`${file}-`) ? `soroe-${name}` : `soroe-${file}-${name}`;
}

/** Renames the classes in the selectors of a CSS Module, and gives the map for the script. */
export function fixNames(file: string, css: string): { css: string; names: Map<string, string> } {
  const names = new Map<string, string>();
  const fixed = css.replaceAll(/\/\*[\s\S]*?\*\//gu, '').replaceAll(/[^{};]+(?=\{)/gu, (selector) =>
    selector.replaceAll(/\.(?<name>-?[a-z_][\w-]*)/giu, (_, name: string) => {
      names.set(name, fixedName(file, name));
      return `.${fixedName(file, name)}`;
    }),
  );
  return { css: fixed, names };
}

/** How the CSS gets to the page: components import theirs, `UiProvider` draws it all, or neither. */
type Styles = 'import' | 'provider' | 'none';

const JSX = join(import.meta.dir, 'jsx');
/** What `@soroe/ui/frame` is made from: it imports no framework. */
export const FRAME_ENTRY = 'lib/frameChannel.ts';

const compiled = (framework: Framework, styles: Styles, allCss: string): BunPlugin => ({
  name: 'compiled-ui',
  setup(build) {
    // The app brings the framework: its JSX runtime stays an import, under its own name
    build.onResolve({ filter: /^#jsx\/./u }, ({ path }) => ({
      path: path.replace('#jsx', SOURCES[framework]),
      external: true,
    }));
    build.onResolve({ filter: /^\.\.\/styles\//u }, ({ path }) => ({ path, external: true }));
    build.onLoad({ filter: /\.module\.css$/u }, async ({ path }) => {
      const file = basename(path, '.module.css');
      const { names } = fixNames(file, await Bun.file(path).text());
      const css = styles === 'import' ? ['base', file] : [];
      return {
        contents: [
          ...css.map((name) => `import '../styles/${name}.css';`),
          `export default ${JSON.stringify(Object.fromEntries(names))};`,
        ].join('\n'),
        loader: 'js',
      };
    });
    build.onLoad({ filter: /\/providerStyles\.ts$/u }, () => ({
      contents: `export const providerStyles = ${JSON.stringify(styles === 'provider' ? allCss : '')};`,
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

async function find(...globs: string[]): Promise<string[]> {
  const found = await Promise.all(
    globs.map((glob) => Array.fromAsync(new Bun.Glob(glob).scan({ cwd: JSX }))),
  );
  return found.flat();
}

/** Everything of the design system is in one layer, so the app's own CSS wins. */
const layer = (css: string): string => `@layer soroe {\n${css}\n}\n`;

/** The CSS in pieces: the tokens and what is for all components (`base`), and each CSS Module. */
async function pieces(): Promise<[name: string, css: string][]> {
  const tokens = await outputs({ entrypoints: [join(import.meta.dir, 'src/tokens.css')] });
  const files = await find('../src/*.module.css', 'lib/*.module.css');
  const modules = await Promise.all(
    files.map(async (path): Promise<[string, string]> => {
      const file = basename(path, '.module.css');
      return [file, fixNames(file, await Bun.file(join(JSX, path)).text()).css];
    }),
  );
  return [
    ['base', [...tokens.values()].join('\n')],
    ...modules.toSorted(([a], [b]) => (a < b ? -1 : 1)),
  ];
}

const exportsOf = (js: string): string[] => new Bun.Transpiler({ loader: 'js' }).scan(js).exports;

/**
 * index.js of the components that import their CSS: only `export … from`, for each component from its
 * own file. A bundler then need not look into the others, and in React each file is a client
 * component of its own instead of all of them together.
 */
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

export async function buildUi(outdir: string): Promise<void> {
  const write = (path: string, text: string): Promise<number> =>
    Bun.write(join(outdir, path), text);
  const [css, sources] = await Promise.all([pieces(), find('*.tsx', 'lib/*.{ts,tsx}')]);
  const allCss = layer(css.map(([, text]) => text).join('\n'));

  const compile = (
    framework: Framework,
    styles: Styles,
    ...files: string[]
  ): Promise<Map<string, string>> =>
    outputs({
      entrypoints: ['index.ts', ...files].map((file) => join(JSX, file)),
      external: FRAMEWORKS.flatMap((name) => [name, `${name}/*`]),
      conditions: [framework],
      plugins: [compiled(framework, styles, allCss)],
      splitting: files.length > 0,
      naming: '[name].[ext]',
      // Without the spaces and with shorter syntax, the scripts are a fifth smaller to install. The names
      // stay: a component keeps its name in the framework's developer tools and in a stack trace. The
      // app's own bundler shortens them.
      minify: { whitespace: true, syntax: true, identifiers: false },
    });
  // The components have hooks and handlers: in a React framework with server components, they are for
  // the browser. A plain function (`todayIn`) stays one that a server component can call.
  // The words have functions in them, which a server component may only hand on by reference. A context
  // cannot be made on the server at all.
  const components = new Set([
    ...sources
      .filter((path) => path.endsWith('.tsx'))
      .map((path) => `${basename(path, '.tsx')}.js`),
    'words.js',
    'useToast.js',
  ]);
  const marked = (framework: Framework, name: string, js: string): string =>
    framework === 'react' && components.has(name) ? `'use client';\n${js}` : js;
  await Promise.all([
    write('styles.css', allCss),
    outputs({ entrypoints: [join(JSX, FRAME_ENTRY)] }).then((files) =>
      write('frame.js', files.get('frameChannel.js') ?? ''),
    ),
    ...css.map(([name, text]) => write(`styles/${name}.css`, layer(text))),
    ...FRAMEWORKS.flatMap((framework) => [
      compile(framework, framework === 'hono' ? 'provider' : 'none').then((files) =>
        write(`${framework}.server.js`, files.get('index.js') ?? ''),
      ),
      compile(framework, 'import', ...sources).then((files) => {
        const index = indexOf(files);
        // Each source file is an entry of the build, so that its code lands in a chunk of its own. The
        // entry itself is only read through index.js: one that index.js does not name is never loaded.
        const reached = (name: string): boolean =>
          name.startsWith('chunk-') || index.includes(`'./${name}'`);
        return Promise.all(
          // One text for each name: the build's own index.js must not be written too
          [...new Map([...files, ['index.js', index]])]
            .filter(([name]) => name === 'index.js' || reached(name))
            .map(([name, js]) => write(`${framework}/${name}`, marked(framework, name, js))),
        );
      }),
    ]),
  ]);
}

if (import.meta.main) {
  const outdir = process.argv[2];
  if (outdir === undefined) throw new Error('usage: bun packages/ui/build.ts <folder>');
  await buildUi(outdir);
}
