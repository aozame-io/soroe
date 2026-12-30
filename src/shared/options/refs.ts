/**
 * Composition: show the stories of other catalogs (soroe or Storybook static builds)
 * in this catalog's sidebar, like Storybook's `refs`.
 *
 * Runs in the manager (browser) and in Bun (config, tests), so it must stay DOM-free.
 * Entries of a ref get the id `<refId>_<storyId>` (same as Storybook, so `?path=` URLs match)
 * and their title is put under the ref's title, so the sidebar, search and keyboard
 * navigation treat them like local entries.
 */
import { boolean, check, guard, pipe } from '#vendor/valibot.js';

import { sanitize } from '../csf/csf';
import { isRecord, stringOr } from '../guards';
import { fieldsOf, kept, Table } from '../model/lists';
import { Address, Title, Word } from '../model/names';
import { read } from '../model/read';
import { text } from '../model/text';
import type { IndexEntry, StoryIndex } from '../types';

/** A ref as written in `soroe.config.ts`. */
export type RefConfig = {
  /** Sidebar label of the composed catalog. Default: the key, as words. */
  title?: string | undefined;
  /**
   * Where the other catalog is served (the folder that has `index.json` and `iframe.html`).
   * `https://user:password@host` signs in with HTTP basic authentication. The catalog's page
   * contains the password, so use one that its readers may know.
   */
  url: string;
  /** Start with the ref's section collapsed. Default: expanded. */
  expanded?: boolean | undefined;
  /** Leaves the catalog out: also one found through a dependency (src/server/config/autoRefs.ts). */
  disable?: boolean | undefined;
};

/** A ref after validation. `id` is the key in `refs`, made URL-safe. */
export type Ref = {
  id: string;
  title: string;
  /** Without the user and password. */
  url: string;
  expanded: boolean;
  /** `Authorization` header for the ref's files, from the user and password in its url. */
  authorization?: string;
};

/** Where an entry composed from a ref really lives. */
export type RefEntry = { ref: Ref; id: string; type: IndexEntry['type'] };

/** Storybook's label for a ref without a title: its key as words (`designSystem` → `Design System`). */
function toTitle(key: string): string {
  const words = key
    .replaceAll(/[A-Z]/gu, (c) => ` ${c}`)
    .replaceAll(/[-_]+(?<c>[a-z\d]?)/giu, (_m, c: string) => ` ${c.toUpperCase()}`)
    .replaceAll(/\s+/gu, ' ')
    .trim();
  return `${words.slice(0, 1).toUpperCase()}${words.slice(1)}`;
}

const CREDENTIALS = /^(?<scheme>https?:\/\/)(?<credentials>[^/@]+)@/u;

function base64(credentials: string): string {
  let plain = credentials;
  try {
    plain = decodeURIComponent(credentials);
  } catch {
    // Not percent-encoded after all: send it as written
  }
  return btoa(String.fromCodePoint(...new TextEncoder().encode(plain)));
}

/** Takes the user and password out of a url: browsers refuse to fetch or embed urls that have them. */
function splitCredentials(url: string): Pick<Ref, 'url' | 'authorization'> {
  const credentials = CREDENTIALS.exec(url)?.groups?.['credentials'];
  if (credentials === undefined) return { url };
  return {
    url: url.replace(CREDENTIALS, '$<scheme>'),
    authorization: `Basic ${base64(credentials)}`,
  };
}

/** Request headers for the ref's files. */
export const refHeaders = (ref: Ref): Record<string, string> => ({
  accept: 'application/json',
  ...(ref.authorization === undefined ? {} : { authorization: ref.authorization }),
});

/**
 * Whether a ref's url is a web address or a path. The url becomes a frame's address, where
 * `javascript:` would run in the catalog's own page, and it may come from a dependency's
 * package.json (src/server/config/autoRefs.ts). Browsers ignore tabs and line breaks inside a scheme and spaces
 * before it, so a url with any of them is refused too.
 */
export function isRefUrl(url: string): boolean {
  // oxlint-disable-next-line no-control-regex -- 制御文字そのものを探している
  if (/[\u0000-\u0020\u007F]/u.test(url)) return false;
  return /^https?:\/\//iu.test(url) || !/^[a-z][a-z\d+.-]*:/iu.test(url);
}

/** A ref that says nothing but that it is off: no mistake to tell of. */
const isOff = (raw: unknown): boolean =>
  raw === false || (isRecord(raw) && raw['disable'] === true);

const RefModel = pipe(
  fieldsOf({
    title: Title,
    url: pipe(
      Address,
      check((url) => isRefUrl(url), 'expected an address with https:// or a path, without spaces'),
    ),
    expanded: boolean(),
    // The manager reads back what the server wrote: there the header is already split off
    authorization: text('Authorization', { min: 1, max: 8192 }),
  }),
  guard((v): v is typeof v & { url: string } => v.url !== undefined, 'it has no `url` to use'),
);

/** The ref at `key`: none when it is off, has no name that can stand in an address, or does not fit. */
function toRef(key: string, raw: unknown): Ref[] {
  const id = sanitize(key);
  if (id === '' || isOff(raw)) return [];
  const [ref] = kept(RefModel, key, raw);
  if (ref === undefined) return [];
  const { title, url, expanded, authorization } = ref;
  return [
    {
      id,
      title: title ?? toTitle(key),
      ...splitCredentials(url.replace(/\/+$/u, '')),
      expanded: expanded !== false,
      ...(authorization === undefined ? {} : { authorization }),
    },
  ];
}

/** Validates `refs`: invalid or disabled (`false`, `disable: true`) refs are dropped. */
export const toRefs = (value: unknown): Ref[] =>
  Object.entries(read(Table, value) ?? {}).flatMap(([key, raw]) => toRef(key, raw));

/** `compare` in `soroe.config.ts`: the catalog to compare this one with. */
export type CompareConfig = {
  /** Where the catalog from before the change is served, like a ref's `url`. */
  url: string;
  /** What the UI calls it. Default: "Before". */
  title?: string | undefined;
  /**
   * The git ref (a tag, branch or commit) this catalog was built from. With `soroe build --review`,
   * the catalog gets a list of the stories changed since that ref, shown when this catalog is chosen.
   */
  ref?: string | undefined;
};

/** A catalog of `compare` after validation. */
export type CompareRef = Ref & { ref?: string };

/** Validates one catalog of `compare` (a url, or `{ url, title }`). The title is empty when there is none. */
export function toCompareRef(value: unknown): CompareRef | undefined {
  const raw = typeof value === 'string' ? { url: value } : value;
  if (!isRecord(raw)) return undefined;
  const ref = toRefs({ compare: { ...raw, title: stringOr(raw['title'], '') } })[0];
  const from = read(Word, raw['ref']);
  return ref === undefined || from === undefined ? ref : { ...ref, ref: from };
}

/**
 * Validates `compare`: one catalog or a list of them, in the order written. Each gets an id for the
 * address (`compareWith=`), made of its title; a catalog without a title, or with a title that leaves
 * nothing, is `compare`. The same id a second time gets `-2`, and so on.
 */
export function toCompareRefs(value: unknown): CompareRef[] {
  const taken = new Set<string>();
  return (Array.isArray(value) ? value : [value]).flatMap((raw: unknown) => {
    const ref = toCompareRef(raw);
    if (ref === undefined) return [];
    const base = sanitize(ref.title) || 'compare';
    let id = base;
    // oxlint-disable-next-line no-restricted-syntax -- counts up until an id is free
    for (let n = 2; taken.has(id); n += 1) id = `${base}-${String(n)}`;
    taken.add(id);
    return [{ ...ref, id }];
  });
}

/**
 * `--compare <url>` or `--compare <title>=<url>`. What stands before the first `=` is a title when it
 * has none of `/`, `:`, `?` and `#`: an address with a `=` has one of them before it.
 */
export function parseCompareFlag(flag: string): CompareConfig {
  const at = flag.indexOf('=');
  const title = at > 0 ? flag.slice(0, at) : '';
  return title === '' || /[/:?#]/u.test(title) ? { url: flag } : { url: flag.slice(at + 1), title };
}

/** `refs` as the config file has them, by id. A dropped ref stays as `false`: it also turns off the
 * dependency's catalog of that name. */
export const toRefConfigs = (value: Record<string, unknown>): Record<string, Ref | false> =>
  Object.fromEntries(
    Object.entries(value).map(([key, raw]) => [sanitize(key), toRef(key, raw)[0] ?? false]),
  );

/** Index files to try, newest format first (`stories.json` is Storybook 6). */
export function indexUrls(ref: Ref): string[] {
  return [`${ref.url}/index.json`, `${ref.url}/stories.json`];
}

/** Canvas URL of a ref entry. Both soroe and Storybook understand `iframe.html?id=&viewMode=`. */
export function refIframeUrl(entry: RefEntry): string {
  const params = new URLSearchParams({ id: entry.id, viewMode: entry.type });
  return `${entry.ref.url}/iframe.html?${params.toString()}`;
}

/** Local entries first, then each ref in config order. Local ids win if they ever collide. */
export function mergeIndexes(local: StoryIndex, composed: IndexEntry[]): StoryIndex {
  const extra = composed.filter((e) => !(e.id in local.entries)).map((e) => [e.id, e] as const);
  return { v: 5, entries: { ...local.entries, ...Object.fromEntries(extra) } };
}
