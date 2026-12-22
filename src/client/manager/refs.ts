/**
 * Composition in the manager: loads the indexes of other catalogs (`refs` in the config),
 * and points the canvas at the other catalog's `iframe.html` while one of its entries is selected.
 *
 * A composed catalog lives on another origin (or at least is another app), so it does not speak
 * our postMessage protocol: the canvas shows it, the addon panel only links to the original.
 */
import { isRecord } from '../../guards';
import {
  composeRefIndex,
  indexUrls,
  refIframeUrl,
  toRefs,
  type Ref,
  type RefEntry,
} from '../../refs';
import type { IndexEntry } from '../../types';
import { t } from '../i18n';
import { h } from './dom';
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

async function fetchRefIndex(ref: Ref): Promise<unknown> {
  for (const url of indexUrls(ref)) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 新しい形式から順に試し、最初に読めたものを使う
      const res = await fetch(url, { cache: 'no-store' });
      // oxlint-disable-next-line no-await-in-loop -- 同上
      if (res.ok) return await res.json();
    } catch {
      // Network / CORS / JSON error: try the next format, then give up on this ref.
    }
  }
  console.warn(`[soroe] could not load the index of ref "${ref.id}" from ${ref.url}`);
  return undefined;
}

/** Loads every ref once. A ref that fails to load is left out of the sidebar. */
export async function loadRefs(): Promise<void> {
  const results = await Promise.all(
    refs.map(async (ref) => ({ ref, data: await fetchRefIndex(ref) })),
  );
  composed = [];
  lookup.clear();
  for (const { ref, data } of results) {
    const { entries, refEntries } = composeRefIndex(ref, data);
    composed.push(...entries);
    for (const [id, entry] of refEntries) lookup.set(id, entry);
    if (ref.expanded && entries.length > 0) state.expanded.add(ref.title);
  }
}

/** Titles of the composed catalogs (their top-level group in the sidebar). */
export function refTitles(): Set<string> {
  return new Set(refs.map((r) => r.title));
}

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
    h(
      'div',
      { class: 'soroe-empty' },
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
