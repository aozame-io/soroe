/** What the grid page shows: the components of the sidebar, or all their stories, in sections. */
import type { IndexEntry } from '../../../types';
import { filterEntries } from '../sidebar/sidebarTree';

export type GridOf = 'components' | 'stories';

type GridCell = {
  /** The story that is drawn. */
  id: string;
  /** The component, or the story in a section of one component. */
  name: string;
  /** For the link: component and story. */
  label: string;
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

/**
 * The sections, in the order of `entries` (the sidebar's). A component stands for itself with its
 * first story. `group` keeps what is in that group, at any depth.
 */
export function gridSections(
  entries: readonly IndexEntry[],
  of: GridOf,
  group = '',
): GridSection[] {
  const sections = new Map<string, GridCell[]>();
  const seen = new Set<string>();
  entries.forEach(({ id, title, name }) => {
    const parts = partsOf(title);
    const path = parts.join('/');
    if (group !== '' && !`${path}/`.startsWith(`${group}/`)) return;
    if (of === 'components' && seen.has(path)) return;
    seen.add(path);
    const component = parts.at(-1) ?? title;
    const key = of === 'components' ? groupOf(title) : path;
    const cells = sections.get(key) ?? [];
    cells.push({
      id,
      name: of === 'components' ? component : name,
      label: `${component} / ${name}`,
    });
    sections.set(key, cells);
  });
  return [...sections].map(([title, cells]) => ({ title, cells }));
}
