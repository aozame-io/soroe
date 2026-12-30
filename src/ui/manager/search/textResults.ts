/** The state of the search in the catalog's text: what is loaded and found. */
import type { Reveal } from '../../../shared/channel/channel';
import type { SearchPart } from '../../../shared/search/parts';
import type { StoryIndex } from '../../../shared/types';
import { refEntryOf, refSearchParts } from '../sidebar/refs';
import { BUILT_IN_TAGS, hiddenFromPanel } from './tagFilter';
import { fetchParts, textSearch, type TextHit, type TextSearch } from './textSearch';

let loading: Promise<void> | undefined;
let search: TextSearch | undefined;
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
export async function refreshTexts(): Promise<void> {
  if (loading === undefined) return;
  loading = undefined;
  await loadTexts();
}

/** `undefined`: the texts are not there yet. */
export function textHits(index: StoryIndex, query: string): TextHit[] | undefined {
  if (search === undefined) return undefined;
  if (last?.index !== index || last.query !== query || last.search !== search)
    last = { index, query, search, hits: search(index, query) };
  return last.hits;
}

/** What the preview shows of the page: the words, where it is a page of this catalog. */
export const revealOf = ({
  entry,
  kind,
  words,
  under,
}: Pick<TextHit, 'entry' | 'kind' | 'words' | 'under'>): Reveal | undefined =>
  kind !== 'tag' && entry.type === 'docs' && refEntryOf(entry.id) === undefined
    ? { id: entry.id, words, under }
    : undefined;
