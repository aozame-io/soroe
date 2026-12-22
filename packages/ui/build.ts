/**
 * Compiles the JSX components for React and for hono/jsx, and their CSS once for both:
 * `bun packages/ui/build.ts <folder>` writes `react.js`, `hono.js` and `styles.css`.
 *
 * Class names are fixed here (`soroe-dialog-actions`), not hashed by the app's bundler: a page that
 * hono/jsx renders on the server has no bundler, only the stylesheet. The CSS is in a layer, so the
 * app's own CSS wins without fighting over specificity.
 */
import { basename, join } from 'node:path';

import type { BunPlugin } from 'bun';

const SOURCES = { react: 'react', hono: 'hono/jsx' } as const;
export type Framework = keyof typeof SOURCES;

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

const fixedNames = (framework: Framework, sheets: Map<string, string>): BunPlugin => ({
  name: 'fixed-class-names',
  setup(build) {
    build.onResolve({ filter: /^#jsx$/u }, () => ({
      path: join(import.meta.dir, `jsx/runtime.${framework}.ts`),
    }));
    build.onLoad({ filter: /\.module\.css$/u }, async ({ path }) => {
      const { css, names } = fixNames(basename(path, '.module.css'), await Bun.file(path).text());
      sheets.set(path, css);
      return { contents: JSON.stringify(Object.fromEntries(names)), loader: 'json' };
    });
  },
});

async function output(config: Bun.BuildConfig): Promise<string> {
  const { outputs } = await Bun.build(config);
  const [first] = outputs;
  if (first === undefined) throw new Error('nothing was built');
  return first.text();
}

export async function buildUi(outdir: string): Promise<void> {
  const sheets = new Map<string, string>();
  await Promise.all(
    (['react', 'hono'] as const).map(async (framework) => {
      const js = await output({
        entrypoints: [join(import.meta.dir, 'jsx/index.ts')],
        packages: 'external',
        jsx: { runtime: 'automatic', importSource: SOURCES[framework], development: false },
        plugins: [fixedNames(framework, sheets)],
      });
      await Bun.write(join(outdir, `${framework}.js`), js);
    }),
  );
  const tokens = await output({ entrypoints: [join(import.meta.dir, 'src/tokens.css')] });
  const parts = [
    tokens,
    ...[...sheets].toSorted(([a], [b]) => (a < b ? -1 : 1)).map(([, css]) => css),
  ];
  await Bun.write(join(outdir, 'styles.css'), `@layer soroe {\n${parts.join('\n')}\n}\n`);
}

if (import.meta.main) {
  const outdir = process.argv[2];
  if (outdir === undefined) throw new Error('usage: bun packages/ui/build.ts <folder>');
  await buildUi(outdir);
}
