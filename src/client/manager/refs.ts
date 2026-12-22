/**
 * Composition in the manager: loads the indexes of other catalogs (`refs` in the config),
 * and points the canvas at the other catalog's `iframe.html` while one of its entries is selected.
 *
 * A composed catalog lives on another origin (or at least is another app), so it does not speak
 * our postMessage protocol: the canvas shows it, the addon panel only links to the original.
 */
import { empty, h } from '#ui';

import { isRecord } from '../../guards';
import {
  composeRefIndex,
  indexUrls,
  loginUrlOf,
  refHeaders,
  refIframeUrl,
  toRefs,
  type Ref,
  type RefEntry,
} from '../../refs';
import type { IndexEntry } from '../../types';
import { t } from '../i18n';
import { getConfig } from './registry';
import type { RootRules } from './sidebarTree';
import { state } from './state';
import { iframe, panelBody } from './ui';
import { previewSrc } from './urlParams';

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

type RefAnswer = { data: unknown } | { loginUrl: string } | undefined;

async function fetchWith(ref: Ref, credentials: RequestCredentials): Promise<RefAnswer> {
  let loginUrl: string | undefined;
  for (const url of indexUrls(ref)) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 新しい形式から順に試し、最初に読めたものを使う
      const res = await fetch(url, { cache: 'no-store', credentials, headers: refHeaders(ref) });
      if (!res.ok && res.status !== 401) continue;
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const data: unknown = await res.json();
      loginUrl ??= loginUrlOf(data);
      if (res.ok && loginUrlOf(data) === undefined) return { data };
    } catch {
      // Network / CORS / JSON error: try the next format, then give up on this ref.
    }
  }
  return loginUrl === undefined ? undefined : { loginUrl };
}

/**
 * Without cookies first: a public catalog allows any origin (`*`), and browsers refuse that answer to
 * a request with cookies. Then with them, for a private catalog the reader has signed in to.
 */
export async function fetchRefIndex(ref: Ref): Promise<RefAnswer> {
  const open = await fetchWith(ref, 'omit');
  if (open !== undefined && 'data' in open) return open;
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

/** Loads every ref. One that fails to load is left out of the sidebar. */
export async function loadRefs(): Promise<void> {
  const results = await Promise.all(
    refs.map(async (ref) => ({ ref, answer: await fetchRefIndex(ref) })),
  );
  composed = [];
  lookup.clear();
  logins.clear();
  for (const { ref, answer } of results) {
    if (answer === undefined) continue;
    if ('loginUrl' in answer) {
      logins.set(ref.id, answer.loginUrl);
      continue;
    }
    const { entries, refEntries } = composeRefIndex(ref, answer.data);
    composed.push(...entries);
    for (const [id, entry] of refEntries) lookup.set(id, entry);
    if (ref.expanded && entries.length > 0) state.expanded.add(ref.title);
  }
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
    state.previewReady = false;
    showingRef = true;
    return true;
  }
  if (showingRef) {
    // Our preview reloads and says `previewReady`, which selects the story again.
    iframe.src = previewSrc(location.search);
    state.previewReady = false;
    showingRef = false;
  }
  return false;
}

/** Addon panel for a ref entry: controls etc. live in the other catalog. */
export function renderRefPanel(entry: RefEntry): void {
  const params = new URLSearchParams({ path: `/${entry.type}/${entry.id}` });
  panelBody.replaceChildren(
    empty(
      h(
        'p',
        null,
        t(
          entry.type === 'docs'
            ? 'This page comes from “{title}”.'
            : 'This story comes from “{title}”.',
          { title: entry.ref.title },
        ),
      ),
      h(
        'a',
        { href: `${entry.ref.url}/?${params.toString()}`, target: '_blank', rel: 'noopener' },
        t('Open it in its own catalog to use the addons'),
      ),
    ),
  );
}
