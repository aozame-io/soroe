/**
 * Which stories render a file: follows the static imports of every story file (and of the files
 * they import) and records, for each file reached, the story files that reach it and in how many
 * imports (0 = the story file itself, 1 = a file it imports, …). Storybook 11 reads this from
 * Vite's module graph; soroe reads the sources itself, so no dev server needs to run.
 */
import { dirname, extname, isAbsolute, join, normalize, resolve } from 'node:path';

import type { StoryIndex } from '../../shared/types';

export type Hit = { storyFile: string; depth: number };
/** Absolute file → the story files (absolute) that reach it, at their smallest depth. */
export type StoryGraph = Map<string, Map<string, number>>;

export const SCRIPT = /\.(?:[cm]?[jt]sx?)$/u;
/** Style sheets, whose own imports are read with a regex too (only `importGraph` with `assets` gets here). */
const STYLES = /\.(?:css|scss|sass|less|styl|pcss)$/u;
const STYLE_IMPORT =
  /@(?:import|use|forward)\s+(?:\([^)]*\)\s*)?(?:url\(\s*)?['"]?(?<at>[^'"\s;)]+)|\bcomposes:[^;}]*?\sfrom\s+['"](?<from>[^'"]+)['"]|\burl\(\s*['"]?(?<url>[^'"()\s]+)/gu;
/** Files whose imports are read with a regex: single-file components and MDX. */
const MARKUP = /\.(?:vue|svelte|astro|mdx)$/u;
const IMPORT_FROM =
  /\bimport\s+(?:[^'"]*?\sfrom\s+)?['"](?<spec>[^'"]+)['"]|\bimport\s*\(\s*['"](?<dyn>[^'"]+)['"]\s*\)/gu;
/** A file whose imports can be read, other than a style sheet. */
export const isScript = (file: string): boolean => SCRIPT.test(file) || MARKUP.test(file);
export const isStyles = (file: string): boolean => STYLES.test(file);
const transpilers = new Map<string, Bun.Transpiler>();

function loader(file: string): 'ts' | 'tsx' | 'js' | 'jsx' {
  const ext = extname(file);
  if (ext.endsWith('tsx')) return 'tsx';
  if (ext.endsWith('ts')) return 'ts';
  return ext.endsWith('jsx') ? 'jsx' : 'js';
}

async function importsOf(file: string): Promise<string[]> {
  const source = await Bun.file(file)
    .text()
    .catch(() => '');
  if (SCRIPT.test(file)) {
    const kind = loader(file);
    let t = transpilers.get(kind);
    if (t === undefined) {
      t = new Bun.Transpiler({ loader: kind });
      transpilers.set(kind, t);
    }
    try {
      return t.scanImports(source).map((i) => i.path);
    } catch {
      return [];
    }
  }
  if (STYLES.test(file)) {
    // `@import 'a.css'` means a file next to this one, or a package
    return [...source.matchAll(STYLE_IMPORT)].flatMap((m) => {
      const spec = m.groups?.['at'] ?? m.groups?.['from'] ?? m.groups?.['url'] ?? '';
      // An image or font: `data:` and addresses are no files
      if (/^(?:[a-z][\w+.-]*:|\/|#)/iu.test(spec)) return [];
      return spec.startsWith('.') ? [spec] : [`./${spec}`, spec];
    });
  }
  if (!MARKUP.test(file)) return [];
  return [...source.matchAll(IMPORT_FROM)].map(
    (m) => m.groups?.['spec'] ?? m.groups?.['dyn'] ?? '',
  );
}

/** A project file an import points to, or undefined for packages and (unless asked for) assets. */
async function target(spec: string, from: string, assets: boolean): Promise<string | undefined> {
  if (spec === '' || spec.startsWith('node:') || spec.startsWith('bun:')) return undefined;
  let found: string;
  try {
    found = await Bun.resolve(spec, dirname(from));
  } catch {
    return undefined;
  }
  if (!isAbsolute(found) || found.split(/[\\/]/u).includes('node_modules')) return undefined;
  return assets || SCRIPT.test(found) || MARKUP.test(found) ? normalize(found) : undefined;
}

/** The project files a file imports. */
async function resolveImports(file: string, assets: boolean): Promise<string[]> {
  const specs = await importsOf(file);
  const targets = await Promise.all(specs.map((s) => target(s, file, assets)));
  return targets.filter((t) => t !== undefined);
}

/** Any project file that `spec` points to from `from`. */
export const resolveImport = (spec: string, from: string): Promise<string | undefined> =>
  target(spec, from, true);
/** The project files that a style sheet imports, images and fonts included. */
export const stylesImports = (file: string): Promise<string[]> => resolveImports(file, true);

/** The graph of every story file in the index. */
export function storyGraph(root: string, index: StoryIndex): Promise<StoryGraph> {
  return importGraph(
    Object.values(index.entries)
      .filter((e) => e.type === 'story')
      .map((e) => resolve(root, e.importPath)),
  );
}

/**
 * The graph of what `files` import, read breadth-first (smallest depth first). With `assets`, also
 * the stylesheets, JSON and other files they import.
 */
export async function importGraph(
  files: string[],
  { assets = false }: { assets?: boolean } = {},
): Promise<StoryGraph> {
  const storyFiles = new Set(files);
  const graph: StoryGraph = new Map();
  const imports = new Map<string, Promise<string[]>>();
  const read = (file: string): Promise<string[]> => {
    let pending = imports.get(file);
    if (pending === undefined) {
      pending = resolveImports(file, assets);
      imports.set(file, pending);
    }
    return pending;
  };
  await Promise.all(
    [...storyFiles].map(async (storyFile) => {
      const seen = new Set([storyFile]);
      let layer = [storyFile];
      // oxlint-disable-next-line no-restricted-syntax -- one layer of imports at a time
      for (let depth = 0; layer.length > 0; depth += 1) {
        const next: string[] = [];
        layer.forEach((file) => {
          let hits = graph.get(file);
          if (hits === undefined) {
            hits = new Map();
            graph.set(file, hits);
          }
          hits.set(storyFile, Math.min(hits.get(storyFile) ?? depth, depth));
        });
        // oxlint-disable-next-line no-await-in-loop -- as above
        const found = await Promise.all(layer.map(read));
        found.flat().forEach((f) => {
          if (seen.has(f)) return;
          seen.add(f);
          next.push(f);
        });
        layer = next;
      }
    }),
  );
  return graph;
}

const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];

/**
 * A component file and its barrel: `Button/index.ts` also stands for `Button/Button.tsx`, and
 * `Button/Button.tsx` for `Button/index.ts`, as in Storybook.
 */
export async function withBarrel(file: string): Promise<string[]> {
  const dir = dirname(file);
  const base = file.slice(dir.length + 1, file.length - extname(file).length);
  const folder = dir.slice(dirname(dir).length + 1);
  const candidates =
    base.toLowerCase() === 'index'
      ? SOURCE_EXTENSIONS.map((ext) => join(dir, `${folder}${ext}`))
      : base.toLowerCase() === folder.toLowerCase()
        ? SOURCE_EXTENSIONS.map((ext) => join(dir, `index${ext}`))
        : [];
  const exists = await Promise.all(candidates.map((c) => Bun.file(c).exists()));
  return [file, ...candidates.filter((_, i) => exists[i] === true)];
}

/** The story files that reach any of `files`, each at its smallest depth. */
export function storiesFor(graph: StoryGraph, files: string[]): Hit[] {
  const best = new Map<string, number>();
  files.forEach((file) => {
    graph.get(normalize(file))?.forEach((depth, storyFile) => {
      best.set(storyFile, Math.min(best.get(storyFile) ?? depth, depth));
    });
  });
  return [...best].map(([storyFile, depth]) => ({ storyFile, depth }));
}
