/** Boots the manager UI (`main.ts`) in happy-dom against a small index; one boot per test file. */
import { spyOn } from 'bun:test';

import type { IndexEntry } from '../../src/shared/types';
import type { API } from '../../src/ui/manager/apiTypes';
import { fakeWindow, flush, urlOf } from './dom';

export const managerConfigScript = (config: Record<string, unknown> = {}): string =>
  `<div id="app"></div><script type="application/json" id="soroe-config">${JSON.stringify({ title: 'My Catalog', dev: true, version: '0.0.9', ...config })}</script>`;

export const entry = (title: string, name: string, more: Partial<IndexEntry> = {}): IndexEntry => ({
  id: `${title.toLowerCase()}--${name.toLowerCase()}`,
  title,
  name,
  exportName: name,
  importPath: `./src/${title}.stories.ts`,
  type: 'story',
  tags: ['dev'],
  ...more,
});

export const $ = (sel: string): HTMLElement => {
  const el = document.querySelector<HTMLElement>(sel);
  if (el === null) throw new Error(`not found: ${sel}`);
  return el;
};
export const $$ = (sel: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(sel)];
export const key = (
  k: string,
  init: KeyboardEventInit = {},
  target: EventTarget = document.body,
): void => {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }),
  );
};
export const path = (): string | null => new URLSearchParams(location.search).get('path');

type SocketListener = (ev: { data: string }) => void;
const devListeners: SocketListener[] = [];
const openListeners: SocketListener[] = [];

/** What the manager sent to the dev server (only with a `wsToken` in the page's config). */
export const sentToDevServer: unknown[] = [];

/** The dev server's socket opened. */
export function devSocketOpened(): void {
  openListeners.forEach((listener) => {
    listener({ data: '' });
  });
}

/** A message of the dev server's socket, as the manager gets it. */
export async function devMessage(msg: unknown): Promise<void> {
  devListeners.forEach((listener) => {
    listener({ data: JSON.stringify(msg) });
  });
  await flush();
}

export type Boot = {
  /** The preview window stand-in (what the manager posted to it). */
  preview: ReturnType<typeof fakeWindow>;
  api: API;
};

/**
 * Boots at `url` with `entries`. `register` runs as an addon before the UI starts (like a manager
 * file); `fetchOther` answers requests other than index.json.
 */
export async function bootManager(o: {
  url: string;
  entries: IndexEntry[];
  register?: (api: API) => void;
  fetchOther?: (url: string, init?: RequestInit) => Response | Promise<Response> | undefined;
}): Promise<Boot> {
  const index = { v: 5, entries: Object.fromEntries(o.entries.map((e) => [e.id, e])) };
  globalThis.fetch = Object.assign(
    async (req: string | URL | Request, init?: RequestInit): Promise<Response> =>
      o.fetchOther?.(urlOf(req), init) ?? Response.json(index),
    { preconnect: () => undefined },
  );
  const logError = console.error.bind(console);
  spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (args[0] instanceof Error && args[0].message.includes('Iframe page loading is disabled'))
      return;
    logError(...args);
  });
  const preview = fakeWindow();
  Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', {
    configurable: true,
    get: () => preview.win,
  });
  Element.prototype.scrollIntoView = () => undefined;
  Object.assign(globalThis, {
    WebSocket: class {
      static readonly OPEN = 1;
      readonly readyState = 1;
      addEventListener(type: string, listener: SocketListener): void {
        if (type === 'message') devListeners.push(listener);
        if (type === 'open') openListeners.push(listener);
      }
      send(data: string): void {
        sentToDevServer.push(JSON.parse(data));
      }
    },
  });
  let api: API | undefined;
  const { addons } = await import('../../src/ui/manager/storybookApi');
  addons.register('test/boot', (registered) => {
    api = registered;
    o.register?.(registered);
  });
  history.replaceState(null, '', o.url);
  const { boot } = await import('../../src/ui/manager/main');
  await boot();
  await flush();
  if (api === undefined) throw new Error('the manager did not start the addons');
  return { preview, api };
}
