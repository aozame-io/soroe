/**
 * The docs pages of the catalog (MDX and Markdown) that a branch changed, with what `git diff` says of
 * each. A page is text, so its changed lines tell more than two pictures of it.
 */
import { dirname, relative, resolve } from 'node:path';

import type { ResolvedConfig } from '../config/config';
import { changedPath, git, type ChangedFiles } from '../project/git';
import type { StoryIndex } from '../types';

type DocsFile = {
  /** Relative to the repository root. */
  file: string;
  /** What `git diff` writes for it, and for the changed pages it imports. */
  patch: string;
};
export type ChangedDoc =
  | ({ status: 'new' | 'modified'; id: string } & DocsFile)
  | ({ status: 'deleted' } & DocsFile);

const PAGE = /\.mdx?$/u;
/** The same text whatever the settings of who builds, with names as they are. */
const DIFF = [
  '-c',
  'core.quotePath=false',
  'diff',
  '--no-color',
  '--no-ext-diff',
  '--no-textconv',
  '--no-renames',
  '--unified=3',
  '--src-prefix=a/',
  '--dst-prefix=b/',
];

const IMPORT = /^(?:import|export)\b[^'";]*['"](?<path>\.[^'"\n]*\.mdx?)['"]/gmu;

/** A page and the pages it is made of (`import Ja from './ja/Page.mdx'`). `seen`: they may import each other. */
async function withImports(page: string, seen = new Set<string>()): Promise<string[]> {
  if (seen.has(page)) return [];
  seen.add(page);
  const file = Bun.file(page);
  const text = (await file.exists()) ? await file.text() : '';
  const imported = [...text.matchAll(IMPORT)].map((m) =>
    resolve(dirname(page), m.groups?.['path'] ?? ''),
  );
  const inner = await Promise.all(imported.map((path) => withImports(path, seen)));
  return [page, ...inner.flat()];
}

/** The patch of each file, by its name. */
async function patchesOf(
  { root, base }: ChangedFiles,
  paths: readonly string[],
): Promise<Map<string, string>> {
  // Without a name, git compares every file
  if (paths.length === 0) return new Map();
  const { out } = await git(root, [...DIFF, base, '--', ...paths.map((p) => `:(top,literal)${p}`)]);
  const patches = out.split(/^(?=diff --git )/mu);
  const found = paths.map(async (path): Promise<[string, string]> => {
    const known = patches.find((p) => p.startsWith(`diff --git a/${path} b/${path}\n`));
    if (known !== undefined) return [path, known];
    // git does not know a file that was never added
    const added = await git(root, [...DIFF, '--no-index', '--', '/dev/null', path]);
    return [path, added.out];
  });
  return new Map(await Promise.all(found));
}

/** The changed pages in the order of the sidebar, then the deleted ones. */
export async function changedDocs(
  config: Pick<ResolvedConfig, 'root' | 'stories' | 'docs'>,
  index: StoryIndex,
  files: ChangedFiles,
): Promise<ChangedDoc[]> {
  const byPath = new Map(
    [...files.changed, ...files.new, ...files.deleted]
      .filter((file) => PAGE.test(file))
      .map((file) => [changedPath(files, file), file]),
  );
  if (byPath.size === 0) return [];
  const written = Object.values(index.entries).filter(
    ({ type, importPath }) => type === 'docs' && PAGE.test(importPath),
  );
  const looked = await Promise.all(
    written.map(async ({ id, importPath }) => {
      const page = resolve(config.root, importPath);
      const madeOf = await withImports(page);
      const parts = madeOf.flatMap((path) => byPath.get(path) ?? []);
      return { id, file: byPath.get(page) ?? relative(files.root, page), parts };
    }),
  );
  const pages = looked.filter(({ parts }) => parts.length > 0);
  const globs = [...config.stories, ...config.docs].map(
    (g) => new Bun.Glob(g.replace(/^\.\//u, '')),
  );
  const deleted = [...byPath].flatMap(([path, file]) => {
    const inside = relative(config.root, path).replaceAll('\\', '/');
    return files.deleted.has(file) && globs.some((glob) => glob.match(inside)) ? [file] : [];
  });
  const patches = await patchesOf(files, [
    ...new Set([...pages.flatMap((p) => p.parts), ...deleted]),
  ]);
  const patchOf = (names: string[]): string =>
    names.map((name) => patches.get(name) ?? '').join('');
  return [
    ...pages.map(({ id, file, parts }) => ({
      status: files.new.has(file) ? ('new' as const) : ('modified' as const),
      id,
      file,
      patch: patchOf(parts),
    })),
    ...deleted
      .toSorted((a, b) => a.localeCompare(b))
      .map((file) => ({ status: 'deleted' as const, file, patch: patchOf([file]) })),
  ];
}
