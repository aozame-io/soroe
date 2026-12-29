/** What the search window lists for a query, and when to list it again. */
import type { IndexEntry, StoryIndex } from '../../../types';
import { t } from '../../i18n';
import { rootRules } from '../sidebar/refs';
import { leafOrder } from '../sidebar/sidebarTree';
import { state } from '../state';
import { recentlyOpened } from './recent';
import { nameRows, recentRows, type SearchRow, textRows } from './searchRows';
import { loadTexts, refreshTexts, textHits } from './textResults';

/** `start`: the place of its first row among the rows of all sections. */
export type SearchSection = { title: string; rows: SearchRow[]; start: number; isCounted: boolean };

export const LIST = 'soroe-search-list';
export const rowId = (at: number): string => `soroe-search-row-${String(at)}`;

/** Into the box, with its words selected: to type over them, or to go on with the arrow keys. False if it is not open. */
export function focusSearch(): boolean {
  const box = document.querySelector<HTMLInputElement>('#soroe-search input');
  box?.focus();
  box?.select();
  return box !== null;
}

let ordered: { index: StoryIndex; entries: IndexEntry[] } | undefined;

function sidebarOrder(index: StoryIndex): IndexEntry[] {
  if (ordered?.index !== index) ordered = { index, entries: leafOrder(index, rootRules()) };
  return ordered.entries;
}

/** `loading`: the texts are not there yet, only the names. */
export function searchSections(
  index: StoryIndex,
  query: string,
): { sections: SearchSection[]; loading: boolean } {
  if (query.trim() === '') {
    const rows = recentRows(index, recentlyOpened(index));
    const recent = { title: t('Recently opened'), rows, start: 0, isCounted: false };
    return { sections: [recent], loading: false };
  }
  const hits = textHits(index, query);
  const names = nameRows(sidebarOrder(index), query);
  const texts = textRows(hits ?? []);
  return {
    sections: [
      { title: t('In names'), rows: names, start: 0, isCounted: true },
      {
        title: t('In docs and descriptions'),
        rows: texts,
        start: names.length,
        isCounted: true,
      },
    ],
    loading: hits === undefined,
  };
}

/** The row to start on. In the list of what was opened last, the one before the one on screen. */
export const firstRow = (rows: readonly SearchRow[], query: string): number =>
  query.trim() === '' && rows.length > 1 && rows[0]?.entry.id === state.selectedId ? 1 : 0;

const watchers = new Set<() => void>();

/** Calls when the lists may have changed, until what it returns is called. */
export function watchSearch(changed: () => void): () => void {
  watchers.add(changed);
  return () => {
    watchers.delete(changed);
  };
}

/** The index, the filters or the texts may have changed. */
export function redrawSearch(): void {
  watchers.forEach((changed) => {
    changed();
  });
}

/** The sources changed (dev server). */
export async function refreshSearch(): Promise<void> {
  await refreshTexts();
  redrawSearch();
}

/** Loads the texts for the first search. The names are found at once. */
export async function showTexts(): Promise<void> {
  await loadTexts();
  redrawSearch();
}
