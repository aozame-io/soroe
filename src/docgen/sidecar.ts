/**
 * Build-time docgen for JSX components: for every story file, the components it imports from the
 * project are read (docgen/react.ts) and their docgen is written to a small module the story's
 * importer loads alongside it. Nothing is added to the component modules themselves, so bundler
 * plugins that read them (Tailwind's) and hot updates are unaffected.
 */
import { mkdir } from 'node:fs/promises';
import { dirname, extname, join, relative } from 'node:path';

import type { ResolvedConfig } from '../config';
import { ownPath } from '../ownPaths';
import { componentDocs, type ComponentDoc } from './react';

const COMPONENT_FILE = /\.[cm]?[jt]sx?$/u;
const transpiler = new Bun.Transpiler({ loader: 'tsx' });

function resolveFrom(spec: string, dir: string): string | undefined {
  if (!spec.startsWith('.') && !spec.startsWith('/')) return undefined;
  try {
    // oxlint-disable-next-line node/no-sync -- ストーリーの import を 1 つずつ解決するだけ
    const path = Bun.resolveSync(spec, dir);
    return COMPONENT_FILE.test(path) && !path.includes('node_modules') ? path : undefined;
  } catch {
    return undefined;
  }
}

type FileDocs = { file: string; docs: ComponentDoc[] };

/** Docgen of the components a story file imports from the project, by file. */
async function storyDocgen(
  story: string,
  cache: Map<string, Promise<FileDocs>>,
): Promise<FileDocs[]> {
  const src = await Bun.file(story).text();
  const imports = transpiler.scanImports(src);
  const files = [...new Set(imports.map((i) => resolveFrom(i.path, dirname(story))))].filter(
    (p): p is string => p !== undefined,
  );
  const docs = await Promise.all(
    files.map((file) => {
      let found = cache.get(file);
      if (found === undefined) {
        found = Bun.file(file)
          .text()
          .then((text) => ({ file, docs: componentDocs(text, file) }));
        cache.set(file, found);
      }
      return found;
    }),
  );
  return docs.filter((d) => d.docs.length > 0);
}

/**
 * The module's code: `[module namespace | null, export name, docgen][]`. A production build
 * imports the component modules, so the docgen is tied to the component objects themselves (names
 * are minified away), and re-exports the story module as `story`, so both end up in one chunk.
 * The dev server only gets names: importing the components or the story from here would turn
 * every edit into a page reload instead of a hot update.
 */
function moduleCode(story: string, files: FileDocs[], linked: boolean): string {
  const imports = linked
    ? [
        `export * as story from ${JSON.stringify(story)};`,
        ...files.map((f, i) => `import * as c${i} from ${JSON.stringify(f.file)};`),
      ]
    : [];
  const rows = files.flatMap((f, i) =>
    f.docs.map(
      (d) =>
        `[${linked ? `c${i}` : 'null'}, ${JSON.stringify(d.exported)}, ${JSON.stringify(d.info)}]`,
    ),
  );
  return [...imports, `export default [\n${rows.join(',\n')}\n];`, ''].join('\n');
}

/**
 * Writes a docgen module for each story file whose imports have components (`linked`: tied to the
 * component modules, for production builds) and returns story file → that module.
 */
export async function writeDocgenModules(
  root: string,
  cacheDir: string,
  storyFiles: readonly string[],
  linked: boolean,
): Promise<Map<string, string>> {
  const cache = new Map<string, Promise<FileDocs>>();
  const out = new Map<string, string>();
  await Promise.all(
    storyFiles
      .filter((f) => COMPONENT_FILE.test(f))
      .map(async (story) => {
        const files = await storyDocgen(story, cache);
        if (files.length === 0) return;
        const rel = relative(root, story).replaceAll('\\', '/');
        const dir = linked ? 'docgen-static' : 'docgen';
        const file = join(cacheDir, dir, `${rel.slice(0, -extname(rel).length)}.js`);
        await mkdir(dirname(file), { recursive: true });
        const code = moduleCode(story, files, linked);
        const prev = await Bun.file(file)
          .text()
          .catch(() => '');
        if (prev !== code) await Bun.write(file, code);
        out.set(story, file);
      }),
  );
  return out;
}

/** The preview entry's import of `registerDocgen`, which the importers below call. */
export const DOCGEN_IMPORT = `import { registerDocgen } from ${JSON.stringify(ownPath('#internal/docgen/registry'))};`;

/** Renderers whose components are not JSX functions (Vue's plugin adds its own docgen). */
const NO_DOCGEN = new Set(['vue', 'svelte', 'lit', 'vanilla']);

/**
 * Writes the docgen modules and returns the code of a story file's importer: the story module,
 * with its docgen passed to `registerDocgen` (in the preview entry) — in production through the
 * docgen module, which re-exports the story, in dev loaded beside it.
 */
export async function docgenImporter(
  config: ResolvedConfig,
  storyFiles: readonly string[],
  linked: boolean,
): Promise<(file: string, target: string) => string> {
  const docgen =
    !config.docgen || NO_DOCGEN.has(config.renderer)
      ? new Map<string, string>()
      : await writeDocgenModules(config.root, config.cacheDir, storyFiles, linked);
  return (file, target) => {
    const doc = docgen.get(file);
    if (doc === undefined) return `() => import(${JSON.stringify(target)})`;
    if (linked)
      return `() => import(${JSON.stringify(doc)}).then((d) => (registerDocgen(d.story, d.default), d.story))`;
    const both = `Promise.all([import(${JSON.stringify(target)}), import(${JSON.stringify(doc)})])`;
    return `() => ${both}.then(([m, d]) => (registerDocgen(m, d.default), m))`;
  };
}
