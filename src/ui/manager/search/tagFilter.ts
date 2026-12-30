/**
 * Sidebar tag filters, as Storybook's: stories with chosen tags are included or excluded; the
 * built-in filters `_docs` / `_play` / `_test` pick docs pages, stories with a play function and
 * tests. The selection lives in the URL (`tags=a;!b;$docs`), and `tags` in the config sets the
 * default selection and hides tags. Stories without the `dev` tag never show in the sidebar.
 */
import { isRecord } from '../../../shared/guards';
import type { IndexEntry, StoryIndex } from '../../../shared/types';
import { refEntryOf } from '../sidebar/refs';
import { describesChanged, matchesStatuses } from '../sidebar/statuses';
import { config, state } from '../state';

type Filter = (entry: IndexEntry, excluded: boolean) => boolean;

/** Tags the filter menu never lists (Storybook's `BUILT_IN_TAGS`). */
export const BUILT_IN_TAGS = new Set([
  'dev',
  'test',
  'autodocs',
  'attached-mdx',
  'unattached-mdx',
  'play-fn',
  'test-fn',
  'manifest',
]);

export const BUILT_IN_FILTERS: Record<string, Filter> = {
  _docs: (e, excluded) => (excluded ? e.type !== 'docs' : e.type === 'docs'),
  _play: (e, excluded) => {
    const play = e.type === 'story' && e.tags.includes('play-fn');
    return excluded ? !play : play;
  },
  _test: (e, excluded) => {
    const test = e.type === 'story' && e.subtype === 'test';
    return excluded ? !test : test;
  },
};

const userTag =
  (tag: string): Filter =>
  (e, excluded) =>
    excluded ? !e.tags.includes(tag) : e.tags.includes(tag);

const URL_TAGS: Record<string, string> = { $docs: '_docs', $play: '_play', $test: '_test' };
const TAG_URLS: Record<string, string> = { _docs: '$docs', _play: '$play', _test: '$test' };

export type TagSelection = { included: string[]; excluded: string[] };

export function parseTagsParam(param: string): TagSelection {
  const out: TagSelection = { included: [], excluded: [] };
  param.split(';').forEach((raw) => {
    if (raw === '') return;
    const excluded = raw.startsWith('!');
    const name = excluded ? raw.slice(1) : raw;
    (excluded ? out.excluded : out.included).push(URL_TAGS[name] ?? name);
  });
  return out;
}

const urlTag = (t: string): string => TAG_URLS[t] ?? t;

export function serializeTagsParam({ included, excluded }: TagSelection): string {
  const plain = included.map(urlTag).toSorted();
  const negated = excluded.map((t) => `!${urlTag(t)}`).toSorted();
  return [...plain, ...negated].join(';');
}

type Option = {
  defaultFilterSelection?: unknown;
  hideFromSidebar?: unknown;
  hideFromFilterPanel?: unknown;
};

function options(): [string, Option][] {
  return Object.entries(config.tags).flatMap(([tag, o]) => (isRecord(o) ? [[tag, o]] : []));
}

export function defaultTagSelection(): TagSelection {
  const all = options();
  const pick = (v: string): string[] =>
    all.filter(([, o]) => o.defaultFilterSelection === v).map(([t]) => t);
  return { included: pick('include'), excluded: pick('exclude') };
}

/** Tags the config hides from the filter menu. */
export function hiddenFromPanel(): Set<string> {
  return new Set(options().flatMap(([t, o]) => (o.hideFromFilterPanel === true ? [t] : [])));
}

/** Whether the entry may ever show in the sidebar (`dev` tag, `hideFromSidebar`). */
function staticallyVisible(e: IndexEntry, hidden: Set<string>): boolean {
  if (e.tags.some((t) => hidden.has(t))) return false;
  if (config.docsMode && e.type !== 'docs') return false;
  const autodocs =
    e.type === 'docs' && !e.tags.includes('attached-mdx') && !e.tags.includes('unattached-mdx');
  // Composed catalogs (older Storybooks) may have no `dev` tag at all.
  return e.tags.includes('dev') || autodocs || refEntryOf(e.id) !== undefined;
}

function groups(tags: string[]): Filter[][] {
  const builtIn = tags.flatMap((t) =>
    Object.hasOwn(BUILT_IN_FILTERS, t) ? [BUILT_IN_FILTERS[t]] : [],
  );
  const user = tags.filter((t) => !Object.hasOwn(BUILT_IN_FILTERS, t)).map(userTag);
  return [builtIn, user].filter(
    (g): g is Filter[] => g.length > 0 && g.every((f) => f !== undefined),
  );
}

/**
 * Storybook's rule: an entry passes when, for each kind (built-in / tags), it matches one of the
 * included filters, and it matches none of the excluded ones.
 */
export function matchesTags(e: IndexEntry, { included, excluded }: TagSelection): boolean {
  return (
    groups(included).every((g) => g.some((f) => f(e, false))) &&
    groups(excluded).every((g) => g.every((f) => f(e, true)))
  );
}

/** Entries the sidebar may list at all (before the user's tag filters). */
export function filterableEntries(index: StoryIndex): IndexEntry[] {
  const hidden = new Set(options().flatMap(([t, o]) => (o.hideFromSidebar === true ? [t] : [])));
  return Object.values(index.entries).filter((e) => staticallyVisible(e, hidden));
}

/** The index the sidebar shows: config rules, then the user's tag filters. */
export function sidebarIndex(): StoryIndex {
  const tagged = filterableEntries(state.index).filter((e) => matchesTags(e, state.tagFilters));
  const passed = tagged.filter(matchesStatuses);
  const describes = describesChanged(passed);
  const listed = new Set(passed);
  return withEntries(tagged.filter((e) => listed.has(e) || describes(e)));
}

/** The same without the filters. */
export const unfilteredIndex = (): StoryIndex => withEntries(filterableEntries(state.index));

const withEntries = (entries: IndexEntry[]): StoryIndex => ({
  ...state.index,
  entries: Object.fromEntries(entries.map((e) => [e.id, e])),
});

/** `tags=` for the URL: unset while the selection is the default one. */
export function tagsParam(): string | undefined {
  const value = serializeTagsParam(state.tagFilters);
  return value === serializeTagsParam(defaultTagSelection()) ? undefined : value;
}

export function readTagsParam(raw: string | undefined): void {
  state.tagFilters = raw === undefined ? defaultTagSelection() : parseTagsParam(raw);
}
