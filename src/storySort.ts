/**
 * Sidebar order, like Storybook's `options.storySort`:
 *
 * ```ts
 * storySort: { order: ['Intro', 'Components', ['Button', '*', 'Deprecated'], '*'], method: 'alphabetical' }
 * ```
 *
 * `order` lists names per level of the title path (`Components/Forms/TextField` → 3 levels, then the
 * story name). A nested array right after a name orders that name's children. `*` marks where unlisted
 * names go (default: after the listed ones). Unlisted titles are sorted alphabetically; stories keep
 * their file order unless `method: 'alphabetical'`. Docs pages always come first within a component.
 */
import type { IndexEntry } from './types';

export type StorySortOrder = (string | StorySortOrder)[];
type StorySortConfig = { order?: StorySortOrder; method?: 'alphabetical' | 'configure' };
export type StorySort = StorySortConfig | ((a: IndexEntry, b: IndexEntry) => number);

function pathOf(e: IndexEntry): string[] {
  return [...e.title.split('/'), e.name];
}

function position(order: StorySortOrder, name: string): number {
  const exact = order.indexOf(name);
  if (exact !== -1) return exact;
  const wildcard = order.indexOf('*');
  return wildcard === -1 ? order.length : wildcard;
}

function childOrder(order: StorySortOrder, name: string): StorySortOrder {
  const next = order[order.indexOf(name) + 1];
  return Array.isArray(next) && order.includes(name) ? next : [];
}

function compareWith(
  config: StorySortConfig,
  a: IndexEntry,
  b: IndexEntry,
  paths: Map<IndexEntry, string[]>,
): number {
  const pa = paths.get(a) ?? pathOf(a);
  const pb = paths.get(b) ?? pathOf(b);
  const titleDepth = Math.min(pa.length, pb.length) - 1;
  let order = config.order ?? [];
  for (let depth = 0; depth < Math.max(pa.length, pb.length); depth += 1) {
    const na = pa[depth];
    const nb = pb[depth];
    if (na === undefined || nb === undefined) return na === undefined ? -1 : 1;
    if (na !== nb) {
      const byOrder = position(order, na) - position(order, nb);
      if (byOrder !== 0) return byOrder;
      const storyLevel = depth >= titleDepth && a.title === b.title;
      if (storyLevel && a.type !== b.type) return a.type === 'docs' ? -1 : 1;
      if (storyLevel && config.method !== 'alphabetical') return 0;
      return na.localeCompare(nb, 'en');
    }
    order = childOrder(order, na);
  }
  return 0;
}

/** Stable sort of index entries (file order is kept where nothing else decides). */
export function sortEntries(entries: IndexEntry[], sort: StorySort = {}): IndexEntry[] {
  if (typeof sort === 'function') return entries.toSorted(sort);
  // Each entry's title path is split once, not once per comparison (n log n of them).
  const paths = new Map(entries.map((e) => [e, pathOf(e)]));
  return entries.toSorted((a, b) => compareWith(sort, a, b, paths));
}
