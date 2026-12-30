/**
 * The docs pages of the catalog (MDX and Markdown) that a branch changed, with what `git diff` says of
 * each. A page is text, so its changed lines tell more than two pictures of it.
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';

import type { StoryIndex } from '../../shared/types';
import type { ResolvedConfig } from '../config/resolvedConfig';
import { changedPath, git, textsBefore, type ChangedFiles } from '../project/git';
import { withoutComments } from './withoutComments';

type DocsFile = {
  /** Relative to the repository root. */
  file: string;
  /** What `git diff` writes for it without its comments, and for the changed pages it imports. */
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
  '--no-index',
  '--no-color',
  '--no-ext-diff',
  '--no-textconv',
  '--no-renames',
  '--no-prefix',
  '--text',
  '--unified=3',
  // Those that a comment leaves behind
  '--ignore-blank-lines',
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

/**
 * The patch of each file, by its name. git compares copies without the comments, so that not a word of
 * them is in a patch. A file in which only comments changed has none.
 */
async function patchesOf(
  files: ChangedFiles,
  paths: readonly string[],
): Promise<Map<string, string>> {
  if (paths.length === 0) return new Map();
  const before = await textsBefore(files, paths);
  const copies = await mkdtemp(join(tmpdir(), 'soroe-docs-'));
  try {
    const copy = (side: 'a' | 'b', path: string, text: string): Promise<number> =>
      Bun.write(join(copies, side, path), withoutComments(text.replaceAll('\r\n', '\n')));
    // git needs both, also when one stays empty
    await Promise.all(['a', 'b'].map((side) => mkdir(join(copies, side))));
    await Promise.all([
      ...[...before].map(([path, text]) => copy('a', path, text)),
      ...paths
        .filter((path) => !files.deleted.has(path))
        .map(async (path) => copy('b', path, await Bun.file(resolve(files.root, path)).text())),
    ]);
    const { out } = await git(copies, [...DIFF, 'a', 'b']);
    const patches = out.split(/^(?=diff --git )/mu);
    return new Map(
      paths.flatMap((path): [string, string][] => {
        // For a file on one side only, git writes that side twice
        const heads = ['a a', 'a b', 'b b'].map(
          (sides) => `diff --git ${sides.replace(' ', `/${path} `)}/${path}\n`,
        );
        const head = heads.find((h) => patches.some((p) => p.startsWith(h)));
        const patch = patches.find((p) => head !== undefined && p.startsWith(head));
        return head === undefined || patch === undefined
          ? []
          : [[path, `diff --git a/${path} b/${path}\n${patch.slice(head.length)}`]];
      }),
    );
  } finally {
    await rm(copies, { recursive: true, force: true });
  }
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
    ...pages
      .map(({ id, file, parts }) => ({
        status: files.new.has(file) ? ('new' as const) : ('modified' as const),
        id,
        file,
        patch: patchOf(parts),
      }))
      .filter(({ status, patch }) => status === 'new' || patch !== ''),
    ...deleted
      .toSorted((a, b) => a.localeCompare(b))
      .map((file) => ({ status: 'deleted' as const, file, patch: patchOf([file]) })),
  ];
}
