/**
 * Composition in the manager: loads the indexes of other catalogs (`refs` in the config),
 * and points the canvas at the other catalog's `iframe.html` while one of its entries is selected.
 *
 * A composed catalog lives on another origin (or at least is another app), so it does not speak
 * our postMessage protocol: the canvas shows it, the addon panel only links to the original.
 */
import { isRecord } from '../../../guards';
import { readBody } from '../../../model/read';
import { CatalogAnswer, composeRefIndex } from '../../../options/catalogIndex';
import {
  indexUrls,
  refHeaders,
  refIframeUrl,
  toRefs,
  type Ref,
  type RefEntry,
} from '../../../options/refs';
import type { SearchPart } from '../../../search/parts';
import type { IndexEntry } from '../../../types';
import { getConfig } from '../registry';
import { fetchParts } from '../search/textSearch';
import { state } from '../state';
import { iframe, setCanvasLoading } from '../ui';
import { previewSrc } from '../urlParams';
import type { RootRules } from './sidebarTree';

function readRefs(): Ref[] {
  const raw = document.querySelector('#soroe-config')?.textContent ?? '';
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? toRefs(Object.fromEntries(toRefList(parsed['refs']))) : [];
  } catch {
    return [];
  }
}

/** The server writes refs as an array (already validated); `toRefs` wants them keyed by id. */
function toRefList(value: unknown): [string, unknown][] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((r: unknown) =>
    isRecord(r) && typeof r['id'] === 'string' ? [[r['id'], r] as [string, unknown]] : [],
  );
}

const refs = readRefs();
const lookup = new Map<string, RefEntry>();
let composed: IndexEntry[] = [];
let showingRef = false;

async function fetchWith(
  ref: Ref,
  credentials: RequestCredentials,
): Promise<CatalogAnswer | undefined> {
  let login: CatalogAnswer | undefined;
  // oxlint-disable-next-line no-restricted-syntax -- 新しい形式から順に試し、最初に読めたものを使う
  for (const url of indexUrls(ref)) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const res = await fetch(url, { cache: 'no-store', credentials, headers: refHeaders(ref) });
      if (!res.ok && res.status !== 401) continue;
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const answer = await readBody(CatalogAnswer, res);
      if (answer?.kind === 'login') login ??= answer;
      else if (res.ok && answer !== undefined) return answer;
    } catch {
      // Network / CORS error: try the next format, then give up on this ref.
    }
  }
  return login;
}

/**
 * Without cookies first: a public catalog allows any origin (`*`), and browsers refuse that answer to
 * a request with cookies. Then with them, for a private catalog the reader has signed in to.
 */
export async function fetchRefIndex(ref: Ref): Promise<CatalogAnswer | undefined> {
  const open = await fetchWith(ref, 'omit');
  if (open?.kind === 'index') return open;
  const answer = (await fetchWith(ref, 'include')) ?? open;
  if (answer === undefined)
    console.warn(`[soroe] could not load the index of ref "${ref.id}" from ${ref.url}`);
  return answer;
}

/** Catalogs waiting for the reader to sign in, and where. */
const logins = new Map<string, string>();

/** Composed catalogs that need a login, in config order. */
export function refLogins(): { ref: Ref; loginUrl: string }[] {
  return refs.flatMap((ref) => {
    const loginUrl = logins.get(ref.id);
    return loginUrl === undefined ? [] : [{ ref, loginUrl }];
  });
}

/** Catalogs whose index could not be read. */
const failed = new Set<string>();

/** Composed catalogs that did not load, in config order: the sidebar says so, as Storybook does. */
export const refFailures = (): Ref[] => refs.filter((ref) => failed.has(ref.id));

/** One that fails to load has no entries in the tree; the sidebar names it below (./refLogin.tsx). */
async function loadAll(): Promise<void> {
  const results = await Promise.all(
    refs.map(async (ref) => ({ ref, answer: await fetchRefIndex(ref) })),
  );
  composed = [];
  lookup.clear();
  logins.clear();
  failed.clear();
  results.forEach(({ ref, answer }) => {
    if (answer === undefined) {
      failed.add(ref.id);
      return;
    }
    if (answer.kind === 'login') {
      logins.set(ref.id, answer.loginUrl);
      return;
    }
    const { entries, refEntries } = composeRefIndex(ref, answer.entries);
    composed.push(...entries);
    refEntries.forEach((entry, id) => {
      lookup.set(id, entry);
    });
    if (ref.expanded && entries.length > 0) state.expanded.add(ref.title);
  });
}

/** How long the first screen waits for the composed catalogs before it shows the reader's own stories. */
const REFS_GRACE = 1000;

/**
 * Loads every ref. With `joined` (the first screen) it gives up waiting after a moment, so that a
 * catalog that does not answer cannot keep the reader's own stories off the screen; `joined` runs
 * when the catalogs come after that.
 */
export async function loadRefs(joined?: () => void, grace = REFS_GRACE): Promise<void> {
  if (joined === undefined) return loadAll();
  if (refs.length === 0) return;
  let gaveUp = false;
  const load = async (): Promise<void> => {
    await loadAll();
    if (gaveUp) joined();
  };
  const wait = async (): Promise<void> => {
    await new Promise<void>((resolve) => {
      setTimeout(resolve, grace);
    });
    gaveUp = true;
  };
  await Promise.race([load(), wait()]);
}

/** Titles of the composed catalogs (their top-level group in the sidebar). */
export function refTitles(): Set<string> {
  return new Set(refs.map((r) => r.title));
}

/** What decides which top-level titles are section headers, and so their place in the sidebar. */
export const rootRules = (): RootRules => ({
  showRoots: getConfig().sidebar?.showRoots,
  plainGroups: refTitles(),
});

export function refIndexEntries(): IndexEntry[] {
  return composed;
}

export function refEntryOf(id: string | undefined): RefEntry | undefined {
  return id === undefined ? undefined : lookup.get(id);
}

/** What the search finds in the texts of the composed catalogs, with their entries' ids here. */
export async function refSearchParts(): Promise<SearchPart[]> {
  const loaded = refs.filter((ref) => composed.some((e) => e.id.startsWith(`${ref.id}_`)));
  const found = await Promise.all(
    loaded.map(async (ref) => {
      const parts = await fetchParts(ref.url, { credentials: 'omit', headers: refHeaders(ref) });
      return parts.map(({ kind, id, name, text }) => ({ kind, id: `${ref.id}_${id}`, name, text }));
    }),
  );
  return found.flat();
}

/** While a ref entry is selected, messages in the canvas are not from our preview. */
export function isShowingRef(): boolean {
  return showingRef;
}

/**
 * Points the canvas at the selected entry: the other catalog's iframe for a ref entry,
 * our own preview otherwise. Returns true when a ref entry is shown.
 */
export function pointCanvas(id: string | undefined): boolean {
  const entry = refEntryOf(id);
  if (entry !== undefined) {
    iframe.src = refIframeUrl(entry);
    // The other catalog does not say when it has drawn its story
    setCanvasLoading(false);
    state.previewReady = false;
    showingRef = true;
    return true;
  }
  if (showingRef) {
    // Our preview reloads and says `previewReady`, which selects the story again.
    iframe.src = previewSrc(location.search);
    setCanvasLoading(true);
    state.previewReady = false;
    showingRef = false;
  }
  return false;
}
