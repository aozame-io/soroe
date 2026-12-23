/** The state of the search in the catalog's text: what is loaded, found and shown. */
import type { SearchPart } from '../../../search/parts';
import type { StoryIndex } from '../../../types';
import type { App } from '../app';
import { closeNarrowSidebar } from '../sidebar/narrowSidebar';
import { refEntryOf, refSearchParts } from '../sidebar/refs';
import { state } from '../state';
import { BUILT_IN_TAGS, hiddenFromPanel } from './tagFilter';
import { fetchParts, textSearch, type TextHit, type TextSearch } from './textSearch';

/** How many results are drawn at once: a short word can be in thousands of texts. */
const PAGE = 30;

let loading: Promise<void> | undefined;
let search: TextSearch | undefined;
let limit = PAGE;
let last: { index: StoryIndex; query: string; search: TextSearch; hits: TextHit[] } | undefined;

async function load(): Promise<void> {
  const all: (readonly SearchPart[])[] = await Promise.all([fetchParts('.'), refSearchParts()]);
  const hidden = hiddenFromPanel();
  search = textSearch(all.flat(), (tag) => BUILT_IN_TAGS.has(tag) || hidden.has(tag));
}

/** Loads the texts, the first time and after the sources changed. */
export function loadTexts(): Promise<void> {
  loading ??= load();
  return loading;
}

/** The sources changed (dev server). What is shown stays until the new texts are there. */
export async function refreshTexts(app: App): Promise<void> {
  if (loading === undefined) return;
  loading = undefined;
  if (state.query.trim() === '') return;
  await loadTexts();
  app.renderSidebar();
}

export type TextResults = {
  /** The first ones, as many as are drawn. */
  hits: TextHit[];
  total: number;
  /** The texts are not there yet. */
  loading: boolean;
};

export function textResults(index: StoryIndex): TextResults | undefined {
  const { query } = state;
  if (query.trim() === '') return undefined;
  if (search === undefined) return { hits: [], total: 0, loading: true };
  if (last?.index !== index || last.query !== query || last.search !== search) {
    if (last?.query !== query) limit = PAGE;
    last = { index, query, search, hits: search(index, query) };
  }
  const { hits } = last;
  return { hits: hits.slice(0, limit), total: hits.length, loading: false };
}

export function showMoreTexts(app: App): void {
  limit += PAGE;
  app.renderSidebar();
}

/** Opens the page or story, and has the preview show the words there. */
export function openTextHit(app: App, { entry, kind, words, under }: TextHit): void {
  if (kind !== 'tag' && entry.type === 'docs' && refEntryOf(entry.id) === undefined)
    state.reveal = { id: entry.id, words, under };
  // Without a docs page, the props are in the Controls
  if (kind === 'prop' && entry.type === 'story') state.panelTab = 'controls';
  app.select(entry.id);
  closeNarrowSidebar(app);
}
