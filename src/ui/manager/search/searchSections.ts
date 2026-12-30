/** What the search window lists for a query, and when to list it again. */
import type { IndexEntry, StoryIndex } from '../../../shared/types';
import { t } from '../../common/i18n';
import { rootRules } from '../sidebar/refs';
import { leafOrder } from '../sidebar/sidebarTree';
import { state } from '../state';
import { recentlyOpened } from './recent';
import { nameRows, recentRows, type SearchRow, sourceRows, textRows } from './searchRows';
import { askSource, refreshSource, type SourceState, sourceState } from './searchSource';
import { loadTexts, refreshTexts, textHits } from './textResults';

export type SearchSection = {
  title: string;
  rows: SearchRow[];
  /** The place of its first row among the rows of all sections. */
  start: number;
  isCounted: boolean;
  /** Stands under the title until there are rows. */
  note?: string | undefined;
};

export type SearchLists = {
  sections: SearchSection[];
  /** The texts are not there yet, only the names. */
  loading: boolean;
  /** The row to start on. */
  first: number;
  /** Rows before this place are of what was typed before; the new ones come in a moment. */
  staleUntil: number;
  /** An addon's results are still to come. */
  isWaiting: boolean;
};

export const LIST = 'soroe-search-list';
export const rowId = (at: number): string => `soroe-search-row-${String(at)}`;

/** Into the box, with its words selected: to type over them, or to go on with the arrow keys. False if it is not open. */
export function focusSearch(): boolean {
  const box = document.querySelector<HTMLInputElement>('#soroe-search[open] input');
  box?.focus();
  box?.select();
  return box !== null;
}

let ordered: { index: StoryIndex; entries: IndexEntry[] } | undefined;

function sidebarOrder(index: StoryIndex): IndexEntry[] {
  if (ordered?.index !== index) ordered = { index, entries: leafOrder(index, rootRules()) };
  return ordered.entries;
}

const withStarts = (sections: readonly Omit<SearchSection, 'start'>[]): SearchSection[] =>
  sections.map((section, i) => {
    const start = sections.slice(0, i).reduce((sum, { rows }) => sum + rows.length, 0);
    return Object.assign(section, { start });
  });

/** An addon's results are left out below a list of words that is this long, and cut to as many. */
const FEW = 5;

/** The component, or the page: what all entries of it share in their ids. */
const componentOf = ({ entry }: SearchRow): string => entry.id.split('--')[0] ?? entry.id;
const titleOf = (row: SearchRow): string => row.title.map(({ text }) => text).join('');

/** The section of an addon's results, and whether it stands over the others. */
function sourceSection(
  index: StoryIndex,
  query: string,
  words: readonly SearchRow[],
): { section: Omit<SearchSection, 'start'>; isFirst: boolean; state: SourceState['state'] } | null {
  const found = sourceState(query);
  if (found === undefined) return null;
  const { source, findings, state: progress } = found;
  const isFirst = source.isFirst(query, words.slice(0, FEW).map(titleOf));
  if (!isFirst && words.length >= FEW) return null;
  // Below the words, only what they have not found
  const listed = new Set(isFirst ? [] : words.map(componentOf));
  const rows = sourceRows(index, findings).filter((row) => !listed.has(componentOf(row)));
  const note = progress === 'loading' ? source.loading() : undefined;
  const section = { title: source.title(), rows: rows.slice(0, FEW), isCounted: false, note };
  return { section, isFirst, state: progress };
}

export function searchSections(index: StoryIndex, query: string): SearchLists {
  const settled = { loading: false, staleUntil: 0, isWaiting: false };
  if (query.trim() === '') {
    const rows = recentRows(index, recentlyOpened(index));
    const recent = { title: t('Recently opened'), rows, start: 0, isCounted: false };
    // The one before the one on screen
    const first = rows.length > 1 && rows[0]?.entry.id === state.selectedId ? 1 : 0;
    return { ...settled, sections: [recent], first };
  }
  const hits = textHits(index, query);
  const names = nameRows(sidebarOrder(index), query);
  const texts = textRows(hits ?? []);
  const words = [
    { title: t('In names'), rows: names, isCounted: true },
    { title: t('In docs and descriptions'), rows: texts, isCounted: true },
  ];
  const own = sourceSection(index, query, [...names, ...texts]);
  const all =
    own === null ? words : own.isFirst ? [own.section, ...words] : [...words, own.section];
  const hasWords = names.length + texts.length > 0;
  const isStale = own?.state === 'stale' && (own.isFirst || !hasWords);
  const staleUntil = isStale ? own.section.rows.length : 0;
  return {
    sections: withStarts(all),
    loading: hits === undefined,
    first: hasWords ? staleUntil : 0,
    staleUntil,
    isWaiting: own !== null && own.state !== 'ready',
  };
}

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
  refreshSource(redrawSearch);
  await refreshTexts();
  redrawSearch();
}

/** Loads the texts for the first search, and asks an addon. The names are found at once. */
export async function searchFor(query: string): Promise<void> {
  askSource(query, redrawSearch);
  if (query.trim() === '') return;
  await loadTexts();
  redrawSearch();
}
