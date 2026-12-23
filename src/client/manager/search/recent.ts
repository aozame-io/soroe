/**
 * The entries opened last, newest first, kept in localStorage. Storybook shows them under
 * "Recently opened" while its search box is focused and empty; so does Soroe (./recentList.tsx).
 */
import { stringArray } from '../../../guards';
import type { IndexEntry, StoryIndex } from '../../../types';
import { store } from '../store';

/** The id of the row or button the arrow keys are on (`aria-activedescendant` of the search box). */
export const RECENT_ACTIVE = 'soroe-recent-active';

const KEY = 'recentlyOpened';
/** Storybook keeps every entry ever opened; a list this long is already more than is read. */
const MOST = 50;

let ids: string[] | undefined;
let open = false;
/** The row the arrow keys are on (the Clear button counts as the row after the last); -1 for none. */
let active = -1;
let shown = 0;

const read = (): string[] => {
  ids ??= (stringArray(store.get(KEY)) ?? []).slice(0, MOST);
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
  active = -1;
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

function itemOf(e: IndexEntry): RecentItem & { key: string } {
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
  for (const id of opened) {
    const entry = index.entries[id];
    if (entry === undefined) continue;
    const { key, ...item } = itemOf(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

/** The search box got the focus (true if that changes what the sidebar shows). */
export function openRecent(): boolean {
  const was = open;
  open = true;
  return !was;
}

/** The search box lost the focus, or an entry was picked. */
export function closeRecent(): boolean {
  const was = open;
  open = false;
  active = -1;
  shown = 0;
  return was;
}

/** What the sidebar shows in place of the tree: nothing while a search is typed or nothing was opened. */
export function recentShown(
  index: StoryIndex,
  query: string,
): { items: RecentItem[]; active: number } | undefined {
  const items = open && query.trim() === '' ? recentItems(index, read()) : [];
  shown = items.length;
  if (shown === 0) active = -1;
  return shown === 0 ? undefined : { items, active };
}

/** An arrow key in the search box: to the next or the previous row, around the ends. False if no list is shown. */
export function stepRecent(by: 1 | -1): boolean {
  if (shown === 0) return false;
  const stops = shown + 1; // the rows and the Clear button
  active = active === -1 && by === -1 ? stops - 1 : (active + by + stops) % stops;
  return true;
}
