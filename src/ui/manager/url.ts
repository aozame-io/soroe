/** Keeps `?path=/story/<id>&args=…&globals=…` in sync with the manager state, in Storybook's format. */
import { buildArgsParam, parseArgsParam, urlGlobalsOver } from '../../shared/csf/urlArgs';
import { refIframeUrl } from '../../shared/options/refs';
import { LOCALE_GLOBAL } from '../addons/i18n/shared';
import { managerQuery } from '../common/urlQuery';
import { followsBrowser } from './componentChoices';
import { readTagsParam, tagsParam } from './search/tagFilter';
import { isPage } from './settings/pages';
import { isShowingRef, refEntryOf } from './sidebar/refs';
import { parseStatusesParam, statusesParam } from './sidebar/statuses';
import { state } from './state';
import { customParams } from './urlParams';

const PATH = /^\/(?<mode>story|docs)\/(?<id>.+)$/u;

/** `a=b&c=d`, leaving `args` / `globals` as built (their `:` and `;` stay readable). */
function query(entries: [string, string][]): string {
  return entries
    .filter(([, v]) => v !== '')
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
}

const encodePath = (path: string): string => encodeURIComponent(path).replaceAll('%2F', '/');

/** `args=` exactly as it is in the address bar now. */
const rawArgs = (): string => /[?&]args=(?<v>[^&]*)/u.exec(location.search)?.groups?.['v'] ?? '';

/** URL args stay as they are until the preview has applied them (`storyPrepared`). */
let pendingUrlArgs = false;

/** Globals of the URL, until the preview has told the initial ones they change. */
let urlGlobals: Record<string, unknown> = {};

export function applyUrlGlobals(): void {
  state.globals = { ...state.globals, ...urlGlobalsOver(state.initialGlobals, urlGlobals) };
  if (state.previewReady) urlGlobals = {};
}

export function urlArgsApplied(): void {
  pendingUrlArgs = false;
}

function argsParam(): string {
  if (pendingUrlArgs) return rawArgs();
  // Neither the code that was written for a function nor a trace of it
  const args = Object.entries(state.args).filter(([key]) => !Object.hasOwn(state.code, key));
  const own = Object.keys(state.code).map((key): [string, unknown] => [
    key,
    state.initialArgs[key],
  ]);
  return buildArgsParam(state.initialArgs, Object.fromEntries([...args, ...own]));
}

function globalsParam(): string {
  // Where the browser decides, a link without a language would open in the reader's: always say it
  const { [LOCALE_GLOBAL]: _, ...others } = state.initialGlobals;
  const known = followsBrowser(LOCALE_GLOBAL) ? others : state.initialGlobals;
  return buildArgsParam(known, state.globals);
}

/**
 * The globals that are not the project's own, for the address of a preview of this catalog. Not known until
 * the canvas is ready, except behind the canvas of a composed catalog, which never says that it is.
 */
export const previewGlobals = (): string | undefined =>
  state.previewReady || isShowingRef()
    ? buildArgsParam(state.initialGlobals, state.globals)
    : undefined;

export function syncUrl(replace = true): void {
  const path =
    state.page ?? (state.selectedId === undefined ? '' : `/${state.viewMode}/${state.selectedId}`);
  const tags = tagsParam();
  const statuses = statusesParam();
  // Custom parameters stay (Storybook keeps them); the layout ones only set the start.
  const url = `?${[
    query([
      ['path', encodePath(path)],
      ['args', argsParam()],
      ['globals', globalsParam()],
    ]),
    // `tags=` stays even when empty: it means "no filters" rather than the default selection
    ...(tags === undefined
      ? []
      : [`tags=${encodeURIComponent(tags).replaceAll('%3B', ';').replaceAll('%24', '$')}`]),
    ...(state.compare === undefined ? [] : [`compare=${state.compare}`]),
    // The first catalog needs no name: links from before there were several stay as they are
    ...(state.compareWith === undefined
      ? []
      : [`compareWith=${encodeURIComponent(state.compareWith)}`]),
    ...(statuses === undefined ? [] : [`statuses=${statuses}`]),
    ...customParams(location.search),
  ].join('&')}`;
  if (url === location.search) return;
  if (replace) history.replaceState(null, '', url);
  else history.pushState(null, '', url);
}

export function readUrl(): void {
  const asked = managerQuery(location.search);
  const path = asked.path ?? '';
  const groups = PATH.exec(path)?.groups;
  const id = groups?.['id'];
  state.page = id === undefined && isPage(path) ? path : undefined;
  if (id !== undefined) {
    state.viewMode = groups?.['mode'] === 'docs' ? 'docs' : 'story';
    state.selectedId = id;
  }
  const args = parseArgsParam(asked.args);
  state.urlArgs = Object.keys(args).length > 0 ? args : undefined;
  pendingUrlArgs = state.urlArgs !== undefined;
  urlGlobals = parseArgsParam(asked.globals);
  applyUrlGlobals();
  state.compare = asked.compare;
  state.compareWith = asked.compareWith;
  readTagsParam(asked.tags);
  state.statusFilters = parseStatusesParam(asked.statuses);
}

/** Standalone canvas URL for "open in new tab" (Storybook's iframe.html query). */
export function iframeUrl(): string {
  if (state.selectedId === undefined) return 'iframe.html';
  const ref = refEntryOf(state.selectedId);
  if (ref !== undefined) return refIframeUrl(ref);
  return `iframe.html?${query([
    ['id', encodeURIComponent(state.selectedId)],
    ['viewMode', state.viewMode],
    ['args', argsParam()],
    ['globals', buildArgsParam({}, state.globals)],
  ])}`;
}
