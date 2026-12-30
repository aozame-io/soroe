/** The rows of the search window: what was opened last, or what a query finds in names and in texts. */
import type { Reveal } from '../../../shared/channel/channel';
import type { IndexEntry, StoryIndex } from '../../../shared/types';
import { filterEntries } from '../sidebar/sidebarTree';
import { itemOf, type RecentItem } from './recent';
import type { SearchFinding } from './searchSource';
import { revealOf } from './textResults';
import { marked, placesIn, type Piece, type TextHit } from './textSearch';

export type SearchRow = {
  key: string;
  kind: RecentItem['kind'] | TextHit['kind'];
  entry: IndexEntry;
  title: Piece[];
  /** Where it is in the sidebar; empty at the top. */
  path: string;
  text: Piece[];
  /** What to mark and scroll to on the page. */
  reveal: Reveal | undefined;
};

const plain = (text: string): Piece[] => (text === '' ? [] : [{ text, hit: false, at: 0 }]);

export const recentRows = (index: StoryIndex, items: readonly RecentItem[]): SearchRow[] =>
  items.flatMap(({ id, kind, label, path }) => {
    const entry = index.entries[id];
    if (entry === undefined) return [];
    return [{ key: id, kind, entry, title: plain(label), path, text: [], reveal: undefined }];
  });

const lower = (text: string): string => text.normalize('NFKC').toLowerCase();

/** Better first: the name itself, names that start with the query, names with one of its words, groups. */
function rank(title: readonly Piece[], query: string): number {
  const name = lower(title.map(({ text }) => text).join(''));
  const typed = lower(query.trim().split('/').at(-1)?.trim() ?? '');
  if (name === typed) return 0;
  if (name.startsWith(typed)) return 1;
  return title.some(({ hit }) => hit) ? 2 : 3;
}

/**
 * Components, stories and pages whose names have every word. A component found by its title stands for
 * its stories; one of them has a row of its own when its name has a word too. `ordered`: as in the sidebar.
 */
export function nameRows(ordered: readonly IndexEntry[], query: string): SearchRow[] {
  const byId = Object.fromEntries(ordered.map((e) => [e.id, e]));
  const matches = filterEntries({ v: 5, entries: byId }, query);
  if (matches === null) return [];
  const byTitle = new Map<string, boolean>();
  const isInTitle = ({ title, ...e }: IndexEntry): boolean => {
    const known = byTitle.get(title);
    if (known !== undefined) return known;
    const bare = { [e.id]: { ...e, title, name: '' } };
    const found = (filterEntries({ v: 5, entries: bare }, query)?.size ?? 0) > 0;
    byTitle.set(title, found);
    return found;
  };
  const withStories = new Set(ordered.filter((e) => e.type === 'story').map((e) => e.title));
  const seen = new Set<string>();
  const rows: SearchRow[] = [];
  const add = (key: string, row: Omit<SearchRow, 'key' | 'text' | 'reveal'>): void => {
    if (seen.has(key)) return;
    seen.add(key);
    rows.push({ key, text: [], reveal: undefined, ...row });
  };
  ordered.forEach((entry) => {
    if (!matches.has(entry.id)) return;
    const own = marked(entry.name, query);
    const isOwnHit = own.some(({ hit }) => hit);
    if (isInTitle(entry)) {
      const { key, kind, label, path } = itemOf(entry);
      // The page of a component is one press away from its stories
      if (kind === 'docs' && withStories.has(entry.title)) return;
      add(key, { kind, entry, title: marked(label, query), path });
      if (entry.type !== 'story' || !isOwnHit) return;
    }
    const path = entry.title.split('/').join(' / ');
    add(entry.id, { kind: entry.type === 'docs' ? 'docs' : 'story', entry, title: own, path });
  });
  return rows
    .map((row) => ({ row, at: rank(row.title, query) }))
    .toSorted((a, b) => a.at - b.at)
    .map(({ row }) => row);
}

export const textRows = (hits: readonly TextHit[]): SearchRow[] =>
  hits.map((hit) => ({
    key: hit.key,
    kind: hit.kind,
    entry: hit.entry,
    title: hit.title,
    path: hit.path.split('/').join(' / '),
    text: hit.text,
    reveal: revealOf(hit),
  }));

/** What an addon found, as far as the sidebar shows it. */
export function sourceRows(index: StoryIndex, findings: readonly SearchFinding[]): SearchRow[] {
  const placeOf = placesIn(index);
  return findings.flatMap(({ kind, id, name, text }) => {
    const entry = placeOf({ kind, id })?.owner;
    if (entry === undefined) return [];
    return [
      {
        key: `source ${kind} ${id} ${name}`,
        kind,
        entry,
        title: plain(name === '' ? entry.name : name),
        path: entry.title.split('/').join(' / '),
        text: plain(text),
        reveal: revealOf({ entry, kind, words: [], under: name }),
      },
    ];
  });
}
