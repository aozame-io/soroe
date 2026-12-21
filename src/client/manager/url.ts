/** Keeps `?path=/story/<id>&args=…&globals=…` in sync with the manager state (Storybook-compatible). */
import { isRecord } from '../../guards';
import { refIframeUrl } from '../../refs';
import type { Globals } from '../../types';
import { isPage } from './pages';
import { refEntryOf } from './refs';
import { diffArgs, state } from './state';

const PATH = /^\/(?<mode>story|docs)\/(?<id>.+)$/u;

function json(raw: string | null): Record<string, unknown> | undefined {
  if (raw === null || raw === '') return undefined;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isRecord(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function definedGlobals(globals: Globals, dropFalse: boolean): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(globals).filter(([, v]) => v !== undefined && !(dropFalse && v === false)),
  );
}

export function syncUrl(replace = true): void {
  const params = new URLSearchParams();
  if (state.page !== undefined) params.set('path', state.page);
  else if (state.selectedId !== undefined)
    params.set('path', `/${state.viewMode}/${state.selectedId}`);
  const args = diffArgs();
  if (Object.keys(args).length > 0) params.set('args', JSON.stringify(args));
  const g = definedGlobals(state.globals, true);
  if (Object.keys(g).length > 0) params.set('globals', JSON.stringify(g));
  const url = `?${params.toString().replaceAll('%2F', '/')}`;
  if (url === location.search) return;
  if (replace) history.replaceState(null, '', url);
  else history.pushState(null, '', url);
}

export function readUrl(): void {
  const params = new URLSearchParams(location.search);
  const path = params.get('path') ?? '';
  const groups = PATH.exec(path)?.groups;
  const id = groups?.['id'];
  state.page = id === undefined && isPage(path) ? path : undefined;
  if (id !== undefined) {
    state.viewMode = groups?.['mode'] === 'docs' ? 'docs' : 'story';
    state.selectedId = id;
  }
  state.urlArgs = json(params.get('args'));
  state.globals = { ...state.globals, ...json(params.get('globals')) };
}

/** Standalone canvas URL for "open in new tab". */
export function iframeUrl(): string {
  if (state.selectedId === undefined) return 'iframe.html';
  const ref = refEntryOf(state.selectedId);
  if (ref !== undefined) return refIframeUrl(ref);
  const p = new URLSearchParams({ id: state.selectedId, viewMode: state.viewMode });
  const args = diffArgs();
  if (Object.keys(args).length > 0) p.set('args', JSON.stringify(args));
  const g = definedGlobals(state.globals, false);
  if (Object.keys(g).length > 0) p.set('globals', JSON.stringify(g));
  return `iframe.html?${p.toString()}`;
}
