/** What the grid page shows: the components of the sidebar, or all their stories, in sections. */
import type { IndexEntry } from '../../../shared/types';
import { filterEntries } from '../sidebar/sidebarTree';

export type GridOf = 'components' | 'stories';

/** How a story, or a component, differs from before. */
export type Change = 'new' | 'modified' | 'affected';

type GridCell = {
  /** The story that is drawn. */
  id: string;
  /** The component, or the story in a section of one component. */
  name: string;
  /** For the link: component and story. */
  label: string;
  /** Only while changes are looked at. */
  change?: Change | undefined;
};

/** `title`: the path of the sidebar group or component, `''` for components without a group. */
export type GridSection = { title: string; cells: GridCell[] };

/** `A / B` as the sidebar splits it: spaces around the slashes do not count. */
const partsOf = (title: string): string[] =>
  title
    .split('/')
    .map((part) => part.trim())
    .filter((part) => part !== '');

const groupOf = (title: string): string => partsOf(title).slice(0, -1).join('/');

/** The component of this title is in the group, at any depth. */
export const isUnder = (title: string, group: string): boolean =>
  `${partsOf(title).join('/')}/`.startsWith(`${group}/`);

/** The groups that hold components, in the order of `entries`. */
export function gridGroups(entries: readonly IndexEntry[]): string[] {
  const groups = new Set(entries.map(({ title }) => groupOf(title)));
  groups.delete('');
  return [...groups];
}

/** Every word of the search is in the title or the story's name, as in the sidebar's search. */
export function searchedEntries(entries: readonly IndexEntry[], query: string): IndexEntry[] {
  const byId = Object.fromEntries(entries.map((e) => [e.id, e]));
  const matches = filterEntries({ v: 5, entries: byId }, query);
  return entries.filter(({ id }) => matches?.has(id) !== false);
}

/** Docs pages and tests have no picture of their own here. */
export const gridEntries = (ordered: readonly IndexEntry[]): IndexEntry[] =>
  ordered.filter((e) => e.type === 'story' && e.subtype !== 'test');

export type Changes = {
  ofStory: (id: string) => Change | undefined;
  /** By the path of its title. */
  ofComponent: (path: string) => Change | undefined;
};

/** A component is new when all its stories are. One that got a story is modified. */
export function changesIn(
  all: readonly IndexEntry[],
  ofStory: (id: string) => Change | undefined,
): Changes {
  const byPath = Map.groupBy(all, ({ title }) => partsOf(title).join('/'));
  return {
    ofStory,
    ofComponent: (path) => {
      const found = (byPath.get(path) ?? []).map(({ id }) => ofStory(id));
      if (found.length > 0 && found.every((change) => change === 'new')) return 'new';
      if (found.some((change) => change === 'new' || change === 'modified')) return 'modified';
      return found.includes('affected') ? 'affected' : undefined;
    },
  };
}

const RANK: Record<Change, number> = { modified: 0, new: 1, affected: 2 };

/** Each component's stories with those that changed the most first. The components keep their order. */
function mostFirst(entries: readonly IndexEntry[], { ofStory }: Changes): IndexEntry[] {
  const rank = ({ id }: IndexEntry): number => {
    const change = ofStory(id);
    return change === undefined ? 3 : RANK[change];
  };
  return [...Map.groupBy(entries, ({ title }) => title).values()].flatMap((stories) =>
    stories.toSorted((a, b) => rank(a) - rank(b)),
  );
}

/**
 * The sections, in the order of `entries` (the sidebar's). A component stands for itself with its
 * first story, or with the first of those that changed the most when `changes` says what changed.
 * `group` keeps what is in that group, at any depth.
 */
export function gridSections(
  entries: readonly IndexEntry[],
  of: GridOf,
  group = '',
  changes?: Changes,
): GridSection[] {
  const sections = new Map<string, GridCell[]>();
  const seen = new Set<string>();
  const ordered = changes === undefined || of === 'stories' ? entries : mostFirst(entries, changes);
  ordered.forEach(({ id, title, name }) => {
    const parts = partsOf(title);
    const path = parts.join('/');
    if (group !== '' && !isUnder(title, group)) return;
    if (of === 'components' && seen.has(path)) return;
    seen.add(path);
    const component = parts.at(-1) ?? title;
    const key = of === 'components' ? groupOf(title) : path;
    const cells = sections.get(key) ?? [];
    cells.push({
      id,
      name: of === 'components' ? component : name,
      label: `${component} / ${name}`,
      change: of === 'components' ? changes?.ofComponent(path) : changes?.ofStory(id),
    });
    sections.set(key, cells);
  });
  return [...sections].map(([title, cells]) => ({ title, cells }));
}
