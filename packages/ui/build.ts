/**
 * Compiles the JSX components for each framework, and their CSS once for all:
 * `bun packages/ui/build.ts <folder>` writes
 *
 * - `preact/`, `react/`, `hono/`: a script for each source file, which imports its own CSS from
 *   `styles/`. A bundler puts in the app the components it uses, and only their CSS
 * - What runs them without a bundler, such as Node.js, cannot import CSS. For React and hono/jsx it
 *   reads the same scripts: they import their CSS under a name (`#style/button.css`) that the
 *   `imports` beside them turns into an empty script there (pack.ts). In hono's, `UiProvider` draws all
 *   the CSS, which it gets the same way (`#provider-styles`); React gets its from the app's bundle
 *   for the browser
 * - `preact.server.js`: all components in one file without CSS, also for a page that loads it from a
 *   CDN with nothing installed (docs/ui/artifacts.md): a browser cannot read `imports`
 * - `styles.css`: all the CSS in one file, to link by hand
 * - `emoji/`: the names of the emoji for the picker, a file for each language, with their license. The
 *   scripts above import them only when a picker shows
 * - `icons/`: the drawings and the names of the icons for the icon picker, imported in the same way
 * - `drag.js`, `draw.js`: drag and drop, and drawing, without a framework and without CSS. The
 *   components of each framework import them from here, so they are there once
 * - `frame.js`: the two ends of the link to a page in an iframe, without a framework and without CSS.
 *   The page inside takes it alone
 *
 * pack.ts says which of them an app gets.
 *
 * Class names are fixed here (`soroe-dialog-actions`), not hashed by the app's bundler: a page that
 * hono/jsx renders on the server has no bundler, only the stylesheet. The CSS is in a layer, so the
 * app's own CSS wins without fighting over specificity.
 */
import { basename, dirname, join } from 'node:path';

import type { BunPlugin } from 'bun';

import { fold } from './fold';
import { indexOf } from './indexFile';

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

/**
 * How the CSS gets to the page: components import theirs (`import`), they import it only where a
 * bundler reads them and else `UiProvider` may draw it all (`named`), or neither.
 */
type Styles = 'import' | 'named' | 'none';

/** The frameworks whose scripts are the same with and without a bundler, and the one with a single file too. */
export const NAMED = ['react', 'hono'] as const satisfies Framework[];
export const SINGLE = ['preact'] as const satisfies Framework[];
const named = (framework: Framework): boolean => NAMED.some((name) => name === framework);
/** What a script imports its CSS as, where `imports` beside the scripts decides what that is. */
export const styleName = (file: string): string => `#style/${file}`;
/** All the CSS as text, or no text: `imports` decides here too. */
export const PROVIDER_STYLES = '#provider-styles';
/** What `#style/…` is where nothing can import CSS: an empty script beside the others. */
export const NO_STYLE = 'noStyle.js';

/**
 * The components of `dir` (what `buildUi` wrote) without their CSS, for a bundle of this repository
 * whose page links `styles.css` itself: the script to start from, and what makes `#style/…` empty.
 */
export const unstyledEntry = (dir: string, framework: string): string =>
  join(
    dir,
    SINGLE.some((name) => name === framework) ? `${framework}.server.js` : `${framework}/index.js`,
  );
export const unstyled: BunPlugin = {
  name: 'unstyled-ui',
  setup(build) {
    build.onResolve({ filter: /^#style\//u }, ({ importer }) => ({
      path: join(dirname(importer), NO_STYLE),
    }));
    build.onResolve({ filter: /^#provider-styles$/u }, ({ importer }) => ({
      path: join(dirname(importer), 'noStyles.js'),
    }));
  },
};

const JSX = join(import.meta.dir, 'jsx');
/** What `@soroe/ui/frame` is made from: it imports no framework. */
export const FRAME_ENTRY = 'lib/frameChannel.ts';
/** What `@soroe/ui/drag` and `@soroe/ui/draw` are made from: neither do they. */
export const PLAIN = { drag: '../drag/index.ts', draw: '../draw/index.ts' } as const;

const compiled = (framework: Framework, styles: Styles): BunPlugin => ({
  name: 'compiled-ui',
  setup(build) {
    // The app brings the framework: its JSX runtime stays an import, under its own name
    build.onResolve({ filter: /^#jsx\/./u }, ({ path }) => ({
      path: path.replace('#jsx', SOURCES[framework]),
      external: true,
    }));
    build.onResolve({ filter: /^\.\.\/styles\/|^#style\/|^#provider-styles$/u }, ({ path }) => ({
      path,
      external: true,
    }));
    // The data of the emoji and the icon picker is one copy for all frameworks, loaded when one first shows
    build.onResolve({ filter: /^\.\/(?:emoji|icon)Data\//u }, ({ path }) => ({
      path: `${styles === 'none' ? '.' : '..'}/${path.includes('/emojiData/') ? 'emoji' : 'icons'}/${basename(path)}.js`,
      external: true,
    }));
    // Drag and drop, and drawing, are one copy too. The single file has them in itself, like the rest
    if (styles !== 'none')
      build.onResolve({ filter: /\/(?:drag|draw)\/index$/u }, ({ path }) => ({
        path: `../${basename(dirname(path))}.js`,
        external: true,
      }));
    build.onLoad({ filter: /\.module\.css$/u }, async ({ path }) => {
      const file = basename(path, '.module.css');
      const { names } = fixNames(file, await Bun.file(path).text());
      const css = styles === 'none' ? [] : ['base', file];
      const from = (name: string): string =>
        styles === 'named' ? styleName(`${name}.css`) : `../styles/${name}.css`;
      return {
        contents: [
          ...css.map((name) => `import '${from(name)}';`),
          `export default ${JSON.stringify(Object.fromEntries(names))};`,
        ].join('\n'),
        loader: 'js',
      };
    });
    build.onLoad({ filter: /\/providerStyles\.ts$/u }, () => ({
      contents:
        styles === 'named' && framework === 'hono'
          ? `export { providerStyles } from '${PROVIDER_STYLES}';`
          : "export const providerStyles = '';",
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

/** In the same order on every machine: a disk lists its files in its own, and index.js follows it. */
async function find(...globs: string[]): Promise<string[]> {
  const found = await Promise.all(
    globs.map((glob) => Array.fromAsync(new Bun.Glob(glob).scan({ cwd: JSX }))),
  );
  return found.flat().toSorted();
}

/**
 * The names for the emoji and the icon picker, as scripts that the components import when they need
 * them. The files have nothing that is not JavaScript, and go out as they are: a build would write each
 * emoji as escapes.
 */
async function namesIn(dir: string, to: string, glob: string): Promise<[string, Blob][]> {
  const files = await Array.fromAsync(new Bun.Glob(glob).scan({ cwd: join(JSX, 'lib', dir) }));
  return files.map((file) => [
    join(to, file.replace(/\.ts$/u, '.js')),
    Bun.file(join(JSX, 'lib', dir, file)),
  ]);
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

/**
 * Without the spaces and with shorter syntax, the scripts are a fifth smaller to install. The names
 * stay: a component keeps its name in the framework's developer tools and in a stack trace. The app's
 * own bundler shortens them.
 */
const MINIFY = { whitespace: true, syntax: true, identifiers: false };

export async function buildUi(outdir: string): Promise<void> {
  const write = (path: string, text: string): Promise<number> =>
    Bun.write(join(outdir, path), text);
  const [css, sources, emoji, icons, drawings, plain] = await Promise.all([
    pieces(),
    // `lib/indexColors.ts` and the like only pass on the names of others: index.js takes those from the
    // files with the code, which say for themselves whether they are for the browser
    find('*.tsx', 'lib/!(index[A-Z]*).{ts,tsx}'),
    namesIn('emojiData', 'emoji', '*.{ts,txt}'),
    namesIn('iconData', 'icons', '??.ts'),
    outputs({ entrypoints: [join(JSX, 'lib/iconData/drawings.ts')], minify: MINIFY }),
    Promise.all(
      Object.entries(PLAIN).map(async ([name, entry]) => {
        const files = await outputs({ entrypoints: [join(JSX, entry)], minify: MINIFY });
        return { file: `${name}.js`, js: files.get('index.js') ?? '' };
      }),
    ),
  ]);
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
      plugins: [compiled(framework, styles)],
      splitting: files.length > 0,
      naming: '[name].[ext]',
      minify: MINIFY,
    });
  // The components have hooks and handlers: in a React framework with server components, they are for
  // the browser. A plain function (`todayIn`) stays one that a server component can call.
  // The words have functions in them, which a server component may only hand on by reference. A context
  // cannot be made on the server at all.
  // What makes the tags and the picture of a shared link runs on the server, and has neither
  const components = new Set([
    ...sources
      .filter(
        (path) => path.endsWith('.tsx') && !/^(?:lib\/)?share[A-Z]\w*$/u.test(path.slice(0, -4)),
      )
      .map((path) => `${basename(path, '.tsx')}.js`),
    ...sources
      .filter((path) => /^lib\/words[A-Z]?\w*\.ts$/u.test(path))
      .map((path) => `${basename(path, '.ts')}.js`),
    'useToast.js',
  ]);
  const marked = (framework: Framework, name: string, js: string): string =>
    framework === 'react' && components.has(name) ? `'use client';\n${js}` : js;
  await Promise.all([
    write('styles.css', allCss),
    ...[...emoji, ...icons].map(([name, text]) => Bun.write(join(outdir, name), text)),
    ...[...drawings].map(([name, text]) => write(`icons/${name}`, text)),
    outputs({ entrypoints: [join(JSX, FRAME_ENTRY)] }).then((files) =>
      write('frame.js', files.get('frameChannel.js') ?? ''),
    ),
    ...plain.map(({ file, js }) => write(file, js)),
    ...css.map(([name, text]) => write(`styles/${name}.css`, layer(text))),
    ...NAMED.map((framework) => write(`${framework}/${NO_STYLE}`, 'export {};\n')),
    write('hono/allStyles.js', `export const providerStyles = ${JSON.stringify(allCss)};\n`),
    write('hono/noStyles.js', "export const providerStyles = '';\n"),
    ...SINGLE.map((framework) =>
      compile(framework, 'none').then((files) =>
        write(`${framework}.server.js`, files.get('index.js') ?? ''),
      ),
    ),
    ...FRAMEWORKS.flatMap((framework) => [
      compile(framework, named(framework) ? 'named' : 'import', ...sources).then((files) => {
        const index = indexOf(
          files,
          plain.map(({ file, js }) => ({ path: `../${file}`, js })),
        );
        // Each source file is an entry of the build, so that its code lands in a file of its own. One that
        // index.js does not name is loaded only by the others, if at all.
        const shown = [...files.keys()].filter((name) => index.includes(`'./${name}'`));
        const scripts = fold(files, shown, (name) => framework === 'react' && components.has(name));
        return Promise.all(
          [...scripts, ['index.js', index] as const].map(([name, js]) =>
            write(`${framework}/${name}`, marked(framework, name, js)),
          ),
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
