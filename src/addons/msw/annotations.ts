// Ported from msw-storybook-addon 3.0.4, MIT, Copyright (c) 2026-present Artem Zakharchenko
// (THIRD_PARTY_NOTICES.md). Changed for soroe: soroe's types and preview API instead of Storybook's.
/** msw addon, shared part: starts the worker and hands it to stories as `context.msw`. */
import { isCommonAssetRequest } from 'msw';

import { isRecord } from '../../guards';
import type { PreviewAddon } from '../../previewApi';
import type { HookContext } from '../../types';
import type { MswApi, SetupFunction } from './types';

/** The catalog's own requests, which no handler is expected to answer. */
const CATALOG_REQUEST = /\.eot$|\.mdx$|iframe\.html|\/_bun\/|\.stories\./u;

const ignored = (request: Request): boolean =>
  isCommonAssetRequest(request) || CATALOG_REQUEST.test(request.url);

/** Warn about requests nothing answers. MSW 2 and 3 name the option and its arguments differently. */
const startOptions = {
  quiet: true,
  // MSW 2
  onUnhandledRequest(request: Request, print: { warning: () => void }): void {
    if (!ignored(request)) print.warning();
  },
  // MSW 3 (`frame` is a request or a WebSocket connection)
  onUnhandledFrame(unhandled: { frame: { data: unknown }; defaults: { warn: () => void } }): void {
    const { data } = unhandled.frame;
    const request = isRecord(data) ? data['request'] : undefined;
    if (!(request instanceof Request && ignored(request))) unhandled.defaults.warn();
  },
};

/**
 * MSW looks for the worker at the root of the site. The catalog can be hosted in a sub-path, so on its
 * preview page the worker is the one next to that page. Other pages (Vitest's browser mode) keep the root.
 */
const workerUrl = (): string =>
  typeof location !== 'undefined' && /\/iframe(?:\.html)?$/u.test(location.pathname)
    ? './mockServiceWorker.js'
    : '/mockServiceWorker.js';

/** Starts a Service Worker (`mockServiceWorker.js` at the root of the catalog, from `msw init`). */
export const defaultSetup: SetupFunction = async () => {
  const { setupWorker } = await import('msw/browser');
  const worker = setupWorker();
  const url = workerUrl();
  await worker.start({ ...startOptions, serviceWorker: { url } });
  // When a catalog is reloaded, the old page has the worker unregister itself while the new page
  // starts. The new page may then be given that same worker, and as a worker only takes over pages when
  // it is new, every request would go to the real network. Another address makes it a new one.
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller === null) {
    await worker.stop();
    await worker.start({ ...startOptions, serviceWorker: { url: `${url}?new` } });
  }
  return worker;
};

let instance: Promise<MswApi> | undefined;

/** `beforeEach({ msw })` for every story; the handlers a story adds are dropped after it. */
export function createPreviewAnnotations(setup: SetupFunction = defaultSetup): PreviewAddon {
  return {
    async beforeEach(context: Partial<Pick<HookContext, 'msw'>>) {
      // `mswLoader()` has set it already (loaders run first) and resets the handlers itself
      if (context.msw !== undefined) return undefined;
      instance ??= Promise.resolve(setup());
      const msw = await instance;
      context.msw = msw;
      return () => {
        msw.resetHandlers();
      };
    },
  };
}
