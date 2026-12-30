/**
 * The search in the text of the catalog: docs pages, and the names and descriptions of components,
 * props and stories, and tags. The file it reads (src/shared/search) is loaded with the first search.
 */
import { unknown } from '#vendor/valibot.js';

import { readBody } from '../../../shared/model/read';
import { compose, fold, SEARCH_FILE, type SearchPart } from '../../../shared/search/parts';
import { toParts } from '../../../shared/search/partsModel';
import type { IndexEntry, StoryIndex } from '../../../shared/types';

/** A text in pieces, with where each starts; `hit` marks those the query matched. */
export type Piece = { text: string; hit: boolean; at: number };

export type TextHit = {
  key: string;
  /** What the words were found in. */
  kind: SearchPart['kind'] | 'tag';
  /** Opened by a click. */
  entry: IndexEntry;
  title: Piece[];
  /** Where the entry is in the sidebar. */
  path: string;
  text: Piece[];
  /** The words to mark on the page, and the heading or name they are under. */
  words: string[];
  under: string;
};

/** A part with its text as the search compares it. */
type Part = { part: SearchPart; name: string; text: string };

const prepare = (part: SearchPart): Part => ({
  part,
  name: fold(part.name),
  text: fold(part.text),
});

/** The words of a query. A slash separates words too, as in the search for names. */
const queryWords = (query: string): string[] => [
  ...new Set(
    fold(compose(query))
      .split(/[\s/]+/u)
      .filter((word) => word !== ''),
  ),
];

/** Where `words` are in a folded text, in order and without overlaps. */
function placesOf(folded: string, words: readonly string[]): [start: number, end: number][] {
  const found: [number, number][] = [];
  words.forEach((word) => {
    // oxlint-disable-next-line no-restricted-syntax -- the next place is looked for behind the one before
    for (let i = folded.indexOf(word); i !== -1; i = folded.indexOf(word, i + word.length))
      found.push([i, i + word.length]);
  });
  const places: [number, number][] = [];
  found
    .toSorted((a, b) => a[0] - b[0] || b[1] - a[1])
    .forEach(([start, end]) => {
      const last = places.at(-1);
      if (last !== undefined && start <= last[1]) last[1] = Math.max(last[1], end);
      else places.push([start, end]);
    });
  return places;
}

function pieces(text: string, words: readonly string[]): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  placesOf(fold(text), words).forEach(([start, end]) => {
    if (start > at) out.push({ text: text.slice(at, start), hit: false, at });
    out.push({ text: text.slice(start, end), hit: true, at: start });
    at = end;
  });
  if (at < text.length) out.push({ text: text.slice(at), hit: false, at });
  return out;
}

/** The text with the words of the query marked. */
export const marked = (text: string, query: string): Piece[] => pieces(text, queryWords(query));

/** Characters shown before the first word found, and in all. */
const BEFORE = 24;
const LENGTH = 140;

/** The text around the first word found. */
function excerpt(text: string, words: readonly string[]): Piece[] {
  const first = placesOf(fold(text), words)[0]?.[0] ?? 0;
  let start = Math.max(0, first - BEFORE);
  // From the start of a word, where there are spaces
  if (start > 0) {
    const space = text.indexOf(' ', start);
    if (space !== -1 && space < first) start = space + 1;
  }
  const end = Math.min(text.length, start + LENGTH);
  const cut = `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
  return pieces(cut, words);
}

const kindOf = (id: string): string => id.split('--')[0] ?? id;
const isAutodocs = (e: IndexEntry): boolean => e.type === 'docs' && e.tags.includes('autodocs');

/** The entries that show a component: its docs page, else its first story. */
function homes(entries: IndexEntry[]): Map<string, IndexEntry> {
  const found = new Map<string, IndexEntry>();
  entries.forEach((e) => {
    const kind = kindOf(e.id);
    const known = found.get(kind);
    if (known === undefined || (known.type !== 'docs' && e.type === 'docs')) found.set(kind, e);
  });
  return found;
}

/** Where a part is shown: the entry it belongs to, and the one that a click opens. */
export function placesIn(
  index: StoryIndex,
): (
  part: Pick<SearchPart, 'kind' | 'id'>,
) => { owner: IndexEntry; target: IndexEntry } | undefined {
  const home = homes(Object.values(index.entries));
  return ({ kind, id }) => {
    const owner = kind === 'component' || kind === 'prop' ? home.get(id) : index.entries[id];
    if (owner === undefined) return undefined;
    // A story's description is on the docs page, when the page has the story
    const page = kind === 'story' ? home.get(kindOf(id)) : undefined;
    const onPage = page !== undefined && isAutodocs(page) && owner.tags.includes('autodocs');
    return { owner, target: onPage ? page : owner };
  };
}

/** One part for each tag of a component, at the first entry that has it. */
function tagParts(entries: IndexEntry[], hidden: (tag: string) => boolean): Part[] {
  const seen = new Set<string>();
  return entries.flatMap((e) =>
    e.tags.flatMap((tag) => {
      const key = `${kindOf(e.id)}\0${tag}`;
      if (hidden(tag) || seen.has(key)) return [];
      seen.add(key);
      return [prepare({ kind: 'story', id: e.id, name: tag, text: '' })];
    }),
  );
}

/** Better first: every word in the name, some of them, only in the text. */
function rank({ name }: Part, words: readonly string[]): number {
  const named = words.filter((w) => name.includes(w)).length;
  if (named === words.length) return 0;
  return named > 0 ? 1 : 2;
}

export type TextSearch = (index: StoryIndex, query: string) => TextHit[];

/**
 * Every word must be in the part, or in the title or name of its entry, and at least one in the part
 * itself. `index`: the entries that the sidebar shows.
 */
export function textSearch(
  parts: readonly SearchPart[],
  hiddenTag: (tag: string) => boolean,
): TextSearch {
  const prepared = parts.map(prepare);
  return (index, query) => {
    const words = queryWords(query);
    if (words.length === 0) return [];
    const entries = Object.values(index.entries);
    const placeOf = placesIn(index);
    const titles = new Map<string, string>();
    const titleOf = (e: IndexEntry): string => {
      const known = titles.get(e.id);
      if (known !== undefined) return known;
      const title = fold(compose(`${e.title} ${e.name}`));
      titles.set(e.id, title);
      return title;
    };
    const found: { rank: number; hit: TextHit }[] = [];
    const look = (p: Part, kind: TextHit['kind'], owner: IndexEntry, target = owner): void => {
      const missing = words.filter((w) => !p.name.includes(w) && !p.text.includes(w));
      if (missing.length === words.length) return;
      const title = titleOf(owner);
      if (!missing.every((w) => title.includes(w))) return;
      // The tree already shows the component by its name
      if (kind === 'component' && !words.some((w) => p.text.includes(w) || !title.includes(w)))
        return;
      const { id, name, text } = p.part;
      found.push({
        rank: kind === 'tag' ? 3 : rank(p, words),
        hit: {
          key: `${kind} ${id} ${String(found.length)}`,
          kind,
          entry: target,
          title: pieces(name === '' ? owner.name : name, words),
          path: owner.title,
          text: text === '' ? [] : excerpt(text, words),
          words,
          under: name,
        },
      });
    };
    prepared.forEach((p) => {
      const place = placeOf(p.part);
      if (place !== undefined) look(p, p.part.kind, place.owner, place.target);
    });
    tagParts(entries, hiddenTag).forEach((p) => {
      const owner = index.entries[p.part.id];
      if (owner !== undefined) look(p, 'tag', owner);
    });
    return found.toSorted((a, b) => a.rank - b.rank).map((f) => f.hit);
  };
}

/** One catalog's parts. A catalog without the file (an older one, a Storybook) has none. */
export async function fetchParts(
  base: string,
  init: RequestInit = {},
): Promise<readonly SearchPart[]> {
  try {
    const res = await fetch(`${base}/${SEARCH_FILE}`, { cache: 'no-store', ...init });
    return res.ok ? toParts(await readBody(unknown(), res)) : [];
  } catch {
    return [];
  }
}
