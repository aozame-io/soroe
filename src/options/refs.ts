/**
 * Composition: show the stories of other catalogs (soroe or Storybook static builds)
 * in this catalog's sidebar, like Storybook's `refs`.
 *
 * Runs in the manager (browser) and in Bun (config, tests), so it must stay DOM-free.
 * Entries of a ref get the id `<refId>_<storyId>` (same as Storybook, so `?path=` URLs match)
 * and their title is put under the ref's title, so the sidebar, search and keyboard
 * navigation treat them like local entries.
 */
import { sanitize } from '../csf/csf';
import { isRecord, stringArray, stringOr } from '../guards';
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
  /** Leaves the catalog out: also one found through a dependency (src/config/autoRefs.ts). */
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
  let text = credentials;
  try {
    text = decodeURIComponent(credentials);
  } catch {
    // Not percent-encoded after all: send it as written
  }
  return btoa(String.fromCodePoint(...new TextEncoder().encode(text)));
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
 * package.json (src/config/autoRefs.ts). Browsers ignore tabs and line breaks inside a scheme and spaces
 * before it, so a url with any of them is refused too.
 */
export function isRefUrl(url: string): boolean {
  // oxlint-disable-next-line no-control-regex -- 制御文字そのものを探している
  if (/[\u0000-\u0020\u007F]/u.test(url)) return false;
  return /^https?:\/\//iu.test(url) || !/^[a-z][a-z\d+.-]*:/iu.test(url);
}

/** Validates `refs`: invalid or disabled (`false`, `disable: true`) refs are dropped. */
export function toRefs(value: unknown): Ref[] {
  if (!isRecord(value)) return [];
  return Object.entries(value).flatMap(([key, raw]) => {
    if (!isRecord(raw) || raw['disable'] === true) return [];
    const url = stringOr(raw['url']);
    const id = sanitize(key);
    if (url === undefined || url === '' || id === '' || !isRefUrl(url)) return [];
    // The manager reads back what the server wrote: there the header is already split off
    const authorization = stringOr(raw['authorization']);
    return [
      {
        id,
        title: stringOr(raw['title'], toTitle(key)),
        ...splitCredentials(url.replace(/\/+$/u, '')),
        expanded: raw['expanded'] !== false,
        ...(authorization === undefined ? {} : { authorization }),
      },
    ];
  });
}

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
  const from = stringOr(raw['ref'], '');
  return ref === undefined || from === '' ? ref : { ...ref, ref: from };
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
export function toRefConfigs(value: unknown): Record<string, Ref | false> | undefined {
  if (!isRecord(value)) return undefined;
  return Object.fromEntries(
    Object.entries(value).map(([key, raw]) => [sanitize(key), toRefs({ [key]: raw })[0] ?? false]),
  );
}

/** Index files to try, newest format first (`stories.json` is Storybook 6). */
export function indexUrls(ref: Ref): string[] {
  return [`${ref.url}/index.json`, `${ref.url}/stories.json`];
}

/** Canvas URL of a ref entry. Both soroe and Storybook understand `iframe.html?id=&viewMode=`. */
export function refIframeUrl(entry: RefEntry): string {
  const params = new URLSearchParams({ id: entry.id, viewMode: entry.type });
  return `${entry.ref.url}/iframe.html?${params.toString()}`;
}

const hasEntries = (data: unknown): boolean =>
  isRecord(data) && (isRecord(data['entries']) || isRecord(data['stories']));

/**
 * The page to sign in at, when a private catalog answered `{ "loginUrl": "https://…" }` instead of
 * its index (as Storybook expects of one). Only http(s): the answer is another site's.
 */
export function loginUrlOf(data: unknown): string | undefined {
  if (hasEntries(data) || !isRecord(data)) return undefined;
  const loginUrl = stringOr(data['loginUrl']);
  return loginUrl !== undefined && /^https?:\/\//iu.test(loginUrl) ? loginUrl : undefined;
}

function rawEntries(data: unknown): unknown[] {
  if (!isRecord(data)) return [];
  // soroe (v1) and Storybook 7+ (v4/v5) keep `entries`; Storybook 6 (v3) keeps `stories`
  const list = isRecord(data['entries']) ? data['entries'] : data['stories'];
  return isRecord(list) ? Object.values(list) : [];
}

function toEntry(raw: unknown): IndexEntry | undefined {
  if (!isRecord(raw)) return undefined;
  const id = stringOr(raw['id']);
  const title = stringOr(raw['title']) ?? stringOr(raw['kind']);
  const name = stringOr(raw['name']) ?? stringOr(raw['story']);
  if (id === undefined || title === undefined || name === undefined) return undefined;
  return {
    id,
    title,
    name,
    exportName: stringOr(raw['exportName'], ''),
    importPath: stringOr(raw['importPath'], ''),
    // Storybook 6 has no `type`; everything in its index is a story
    type: raw['type'] === 'docs' ? 'docs' : 'story',
    tags: stringArray(raw['tags']) ?? [],
  };
}

/**
 * Turns the index of another catalog into entries for this one.
 * Unknown shapes give no entries instead of throwing: one broken ref must not break the sidebar.
 */
export function composeRefIndex(
  ref: Ref,
  data: unknown,
): { entries: IndexEntry[]; refEntries: Map<string, RefEntry> } {
  const entries: IndexEntry[] = [];
  const refEntries = new Map<string, RefEntry>();
  rawEntries(data).forEach((raw) => {
    const entry = toEntry(raw);
    if (entry === undefined) return;
    const id = `${ref.id}_${entry.id}`;
    entries.push({ ...entry, id, title: `${ref.title}/${entry.title}` });
    refEntries.set(id, { ref, id: entry.id, type: entry.type });
  });
  return { entries, refEntries };
}

/** Local entries first, then each ref in config order. Local ids win if they ever collide. */
export function mergeIndexes(local: StoryIndex, composed: IndexEntry[]): StoryIndex {
  const extra = composed.filter((e) => !(e.id in local.entries)).map((e) => [e.id, e] as const);
  return { v: 5, entries: { ...local.entries, ...Object.fromEntries(extra) } };
}
