/**
 * The entries opened last, newest first, kept in localStorage. Storybook shows them under
 * "Recently opened" while its search box is empty; so does Soroe (./searchWindow.tsx).
 */
import type { IndexEntry, StoryIndex } from '../../../shared/types';
import { store } from '../store';

const KEY = 'recentlyOpened';
/** Storybook keeps every entry ever opened; a list this long is already more than is read. */
const MOST = 50;

let ids: string[] | undefined;

const read = (): string[] => {
  ids ??= (store.get(KEY) ?? []).slice(0, MOST);
  return ids;
};

/** Puts the entry in front. Opening the same one again changes nothing. */
export function noteOpened(id: string): void {
  const now = read();
  if (now[0] === id) return;
  ids = [id, ...now.filter((x) => x !== id)].slice(0, MOST);
  store.set(KEY, ids);
}

/** Forgets all but the one in front (the one on screen), as Storybook's "Clear" does. */
export function clearRecent(): void {
  ids = read().slice(0, 1);
  store.set(KEY, ids);
}

export type RecentItem = {
  /** The entry to open: the story opened last of a component, or the docs page. */
  id: string;
  kind: 'component' | 'docs';
  label: string;
  /** Where it is in the tree, `Group / Sub`; empty at the top. */
  path: string;
};

const SEP = ' / ';

/** An entry as a row; rows with the same `key` stand for the same. */
export function itemOf(e: IndexEntry): RecentItem & { key: string } {
  const parts = e.title.split('/').map((p) => p.trim());
  const last = parts.at(-1) ?? e.title;
  const parents = parts.slice(0, -1).join(SEP);
  // A story stands for its component, as in Storybook's list: one row for all its stories
  if (e.type === 'story')
    return { key: `c:${e.title}`, id: e.id, kind: 'component', label: last, path: parents };
  // A page of its own carries its title; a component's page is "Docs" of that component
  if (e.tags.includes('unattached-mdx'))
    return { key: e.id, id: e.id, kind: 'docs', label: last, path: parents };
  return { key: e.id, id: e.id, kind: 'docs', label: e.name, path: parts.join(SEP) };
}

/** The list for these ids: entries that still exist, one row per component. */
export function recentItems(index: StoryIndex, opened: readonly string[]): RecentItem[] {
  const seen = new Set<string>();
  const out: RecentItem[] = [];
  opened.forEach((id) => {
    const entry = index.entries[id];
    if (entry === undefined) return;
    const { key, ...item } = itemOf(entry);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(item);
  });
  return out;
}

/** What was opened last, for the search while nothing is typed. */
export const recentlyOpened = (index: StoryIndex): RecentItem[] => recentItems(index, read());
