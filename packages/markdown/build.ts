/**
 * Compiles the Markdown parts for each framework, and their CSS once for all, in the same shape as
 * `@soroe/ui` (../ui/build.ts, which says why): `bun packages/markdown/build.ts <folder>` writes
 *
 * - `preact/`, `react/`, `hono/`: a script for each source file, which imports its own CSS from `styles/`
 * - `preact.server.js`, `react.server.js`, `hono.server.js`: everything in one file, for what runs it
 *   without a bundler. In hono's, `MarkdownStyles` draws the CSS
 * - `marked.js`: the part of marked that reads Markdown, once for the three folders. The files for a
 *   server have it inside
 * - `rich.js` in each folder and `preact.rich.server.js`, …: the rich text editor, on its own path, so
 *   that the other parts do not bring its engine
 * - `prosemirror.js`: what the rich text editor uses of ProseMirror (src/pm.ts), once for the three folders
 * - `styles.css`: all the CSS in one file, to link by hand
 *
 * The framework stays an import: the app brings it.
 */
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { BunPlugin } from 'bun';

import { fixNames, FRAMEWORKS, SOURCES, type Framework } from '../ui/build';

/** How the CSS gets to the page: the parts import theirs, `MarkdownStyles` draws it all, or neither. */
type Styles = 'import' | 'component' | 'none';

const SRC = join(import.meta.dir, 'src');
/** The files with state or events in them. */
const CLIENT = new Set(['markdownEditor.js', 'richTextEditor.js']);

/**
 * The editor keeps what is typed and listens to keys: in a React framework with server components it
 * is for the browser. `Markdown` alone stays a part a server can draw.
 */
const marked = (framework: Framework, name: string, js: string): string =>
  framework === 'react' && CLIENT.has(name) ? `'use client';\n${js}` : js;

const compiled = (framework: Framework, styles: Styles, allCss: string): BunPlugin => ({
  name: 'compiled-markdown',
  setup(build) {
    build.onResolve({ filter: /^#jsx\/./u }, ({ path }) => ({
      path: path.replace('#jsx', SOURCES[framework]),
      external: true,
    }));
    build.onResolve({ filter: /^#soroe-ui$/u }, () => ({
      path: `@soroe/ui/${framework}`,
      external: true,
    }));
    // One copy of the reader for the three folders; a file for a server carries its own
    if (styles === 'import') {
      build.onResolve({ filter: /^marked$/u }, () => ({ path: '../marked.js', external: true }));
      build.onResolve({ filter: /^\.\/pm$/u }, () => ({
        path: '../prosemirror.js',
        external: true,
      }));
    }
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
    build.onLoad({ filter: /\/markdownStylesText\.ts$/u }, () => ({
      contents: `export const markdownStylesText = ${JSON.stringify(styles === 'component' ? allCss : '')};`,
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

/** The two ways in: all parts but the rich text editor, and that one. */
const ENTRIES = ['index', 'rich'] as const;

/** index.js or rich.js of the parts that import their CSS: only `export … from`, each part from its own file. */
function indexOf(files: ReadonlyMap<string, string>, entry: (typeof ENTRIES)[number]): string {
  const left = new Set(exportsOf(files.get(`${entry}.js`) ?? ''));
  const lines: string[] = [];
  for (const [file, js] of files) {
    if (ENTRIES.some((name) => file === `${name}.js`) || file.startsWith('chunk-')) continue;
    const names = exportsOf(js).filter((name) => left.delete(name));
    if (names.length > 0) lines.push(`export { ${names.join(', ')} } from './${file}';`);
  }
  if (left.size > 0) throw new Error(`not in a file of its own: ${[...left].join(', ')}`);
  return `${lines.toSorted().join('\n')}\n`;
}

export async function buildMarkdown(outdir: string): Promise<void> {
  const write = (path: string, text: string): Promise<number> =>
    Bun.write(join(outdir, path), text);
  const [css, sources] = await Promise.all([pieces(), find('*.tsx')]);
  const allCss = layer(css.map(([, text]) => text).join('\n'));

  const compile = (
    framework: Framework,
    styles: Styles,
    entries: readonly string[],
    ...files: string[]
  ): Promise<Map<string, string>> =>
    outputs({
      entrypoints: [...entries.map((name) => `${name}.ts`), ...files].map((file) =>
        join(SRC, file),
      ),
      external: [...FRAMEWORKS.flatMap((name) => [name, `${name}/*`]), '@soroe/ui', '@soroe/ui/*'],
      conditions: [framework],
      plugins: [compiled(framework, styles, allCss)],
      splitting: files.length > 0,
      naming: '[name].[ext]',
    });
  const reader = await outputs({
    entrypoints: [fileURLToPath(import.meta.resolve('marked'))],
    minify: true,
    naming: 'marked.[ext]',
  });
  const engine = await outputs({
    entrypoints: [join(SRC, 'pm.ts')],
    minify: true,
    naming: 'prosemirror.[ext]',
  });
  await Promise.all([
    write('styles.css', allCss),
    // Only `Lexer` is used; marked is one file, so all of it comes
    write('marked.js', reader.get('marked.js') ?? ''),
    // Only what src/pm.ts names
    write('prosemirror.js', engine.get('prosemirror.js') ?? ''),
    ...css.map(([name, text]) => write(`styles/${name}.css`, layer(text))),
    ...FRAMEWORKS.flatMap((framework) => [
      compile(framework, framework === 'hono' ? 'component' : 'none', ['index']).then((files) =>
        write(`${framework}.server.js`, files.get('index.js') ?? ''),
      ),
      // The engine is inside: what runs this file has no bundler to bring it
      compile(framework, 'none', ['rich']).then((files) =>
        write(`${framework}.rich.server.js`, files.get('rich.js') ?? ''),
      ),
      compile(framework, 'import', ENTRIES, ...sources).then((files) =>
        Promise.all(
          Array.from(
            new Map([
              ...files,
              ...ENTRIES.map((name): [string, string] => [`${name}.js`, indexOf(files, name)]),
            ]),
            ([name, js]) => write(`${framework}/${name}`, marked(framework, name, js)),
          ),
        ),
      ),
    ]),
  ]);
}

if (import.meta.main) {
  const outdir = process.argv[2];
  if (outdir === undefined) throw new Error('usage: bun packages/markdown/build.ts <folder>');
  await buildMarkdown(outdir);
}
