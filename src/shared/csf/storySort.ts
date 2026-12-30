/**
 * Sidebar order, the same as Storybook's (11.0.7) `options.storySort`:
 *
 * ```ts
 * storySort: { order: ['Intro', 'Components', ['Button', '*', 'Deprecated'], '*'], method: 'alphabetical' }
 * ```
 *
 * Without `storySort`, entries follow their files (by path) and, within a file, the order of the
 * file (the docs page first). With it, titles are compared level by level (`Components/Forms/TextField`
 * → 3 levels; with `includeNames` the story name is one more level): a shorter title comes first,
 * names listed in `order` come in that order (`*` marks where unlisted names go, else they go last), a
 * nested array right after a name (or after `*`) orders the next level, and unlisted names keep the
 * file order (`method: 'configure'`, the default) or are sorted by name (`'alphabetical'`, with
 * numbers compared as numbers: `Item 2` before `Item 10`). Entries of the same title keep the file
 * order unless `includeNames`. The sort is stable, so ties keep the file order.
 */
import type { IndexEntry } from '../types';

export type StorySortOrder = (string | StorySortOrder)[];
type StorySortConfig = {
  order?: StorySortOrder | undefined;
  method?: 'alphabetical' | 'configure' | undefined;
  includeNames?: boolean | undefined;
  locales?: string | undefined;
};
export type StorySort =
  | StorySortConfig
  | StorySortOrder
  | ((a: IndexEntry, b: IndexEntry) => number);
type Compare = (a: IndexEntry, b: IndexEntry) => number;

// Storybook's STORY_KIND_PATH_SEPARATOR
const SEPARATOR = /\s*\/\s*/u;

/** Index of `name` in `order`; an unlisted name goes where `*` is, else after all. */
function position(order: StorySortOrder, name: string, wildcard: number): number {
  const at = order.indexOf(name);
  if (at !== -1) return at;
  return wildcard === -1 ? order.length : wildcard;
}

function compareWith(
  config: StorySortConfig,
  a: IndexEntry,
  b: IndexEntry,
  paths: Map<IndexEntry, string[]>,
): number {
  if (a.title === b.title && config.includeNames !== true) return 0;
  const pa = paths.get(a) ?? [];
  const pb = paths.get(b) ?? [];
  let order = config.order ?? [];
  // oxlint-disable-next-line no-restricted-syntax -- speed: compares two titles level by level while sorting, and stops at the first that differs
  for (let depth = 0; depth < Math.max(pa.length, pb.length); depth += 1) {
    const na = pa[depth];
    const nb = pb[depth];
    // both end here: `/Button` starts with an empty level (Storybook compares no further)
    if ((na ?? '') === '' && (nb ?? '') === '') return 0;
    // a shorter title comes first
    if (na === undefined || na === '') return -1;
    if (nb === undefined || nb === '') return 1;
    if (na !== nb) {
      const wildcard = order.indexOf('*');
      if (order.includes(na) || order.includes(nb)) {
        return position(order, na, wildcard) - position(order, nb, wildcard);
      }
      if (config.method !== 'alphabetical') return 0;
      return na.localeCompare(nb, config.locales === '' ? undefined : config.locales, {
        numeric: true,
        sensitivity: 'accent',
      });
    }
    const at = order.includes(na) ? order.indexOf(na) : order.indexOf('*');
    const nested = order[at + 1];
    order = at !== -1 && Array.isArray(nested) ? nested : [];
  }
  return 0;
}

/** What compares two entries as `sort` says. Title paths are split once, not once per comparison. */
function comparer(sort: StorySort, files: readonly IndexEntry[]): Compare {
  if (typeof sort === 'function') return sort;
  const config: StorySortConfig = Array.isArray(sort) ? { order: sort } : sort;
  const paths = new Map(
    files.map((e) => [
      e,
      [...e.title.trim().split(SEPARATOR), ...(config.includeNames === true ? [e.name] : [])],
    ]),
  );
  return (a, b) => compareWith(config, a, b, paths);
}

/**
 * Stable sort of index entries (given in file order within each file). `fileOrder` lists the import
 * paths in the order the `stories` patterns found them (Storybook's `fileNameOrder`); files it does
 * not list go after, by path.
 *
 * Each of `sorters` only decides the order of the entries that those before it consider equal.
 */
export function sortEntriesBy(
  entries: IndexEntry[],
  sorters: readonly StorySort[],
  fileOrder: readonly string[] = [],
): IndexEntry[] {
  const rank = new Map(fileOrder.map((f, i) => [f, i]));
  const at = (e: IndexEntry): number => rank.get(e.importPath) ?? fileOrder.length;
  // Storybook sorts by file first when there is no storySort, and its storySort sees entries in that
  // order, so ties keep it.
  const files = entries.toSorted(
    (a, b) =>
      at(a) - at(b) || (a.importPath < b.importPath ? -1 : a.importPath > b.importPath ? 1 : 0),
  );
  if (sorters.length === 0) return files;
  const compares = sorters.map((one) => comparer(one, files));
  return files.toSorted((a, b) =>
    compares.reduce((by, compare) => (by === 0 ? compare(a, b) : by), 0),
  );
}

/** The same with one sorter (`storySort`), or none. */
export const sortEntries = (
  entries: IndexEntry[],
  sort?: StorySort,
  fileOrder: readonly string[] = [],
): IndexEntry[] => sortEntriesBy(entries, sort === undefined ? [] : [sort], fileOrder);
