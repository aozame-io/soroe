// Ported from msw-storybook-addon 3.0.4, MIT, Copyright (c) 2026-present Artem Zakharchenko
// (THIRD_PARTY_NOTICES.md). Changed for soroe: soroe's types and preview API instead of Storybook's.
/** msw addon, shared part: starts the worker and hands it to stories as `context.msw`. */
import { isCommonAssetRequest } from 'msw';

import type { PreviewAddon } from '../../../previewApi';
import { isRecord } from '../../../shared/guards';
import type { HookContext } from '../../../shared/types';
import { keepRegistered } from './keepWorker';
import type { MswApi, SetupFunction } from './types';

/** The catalog's own requests, which no handler is expected to answer. */
const CATALOG_REQUEST = /\.eot$|\.mdx$|iframe\.html|\/_bun\/|\.stories\.|\/soroe-search\//u;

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

const isPreviewPage = (): boolean =>
  typeof location !== 'undefined' && /\/iframe(?:\.html)?$/u.test(location.pathname);

/**
 * MSW looks for the worker at the root of the site. The catalog can be hosted in a sub-path, so on its
 * preview page the worker is the one next to that page. Other pages (Vitest's browser mode) keep the root.
 */
const workerUrl = (): string =>
  isPreviewPage() ? './mockServiceWorker.js' : '/mockServiceWorker.js';

/** MSW waits a second for a worker that has just been registered: one that answers does so by then. */
const ANSWER_MS = 2000;
/** A worker the browser does not have yet is downloaded first. */
const DOWNLOAD_MS = 10_000;
/** To stop is one message and its answer. */
const STOP_MS = 500;
const TRIES = 4;

/**
 * Whether it has finished within `ms`. MSW waits for the worker's answers without a limit, and a worker
 * that has been replaced or unregistered meanwhile never gives them.
 */
function finished(action: Promise<unknown>, ms: number): Promise<boolean> {
  const done = async (): Promise<boolean> => {
    await action;
    return true;
  };
  return Promise.race([
    done(),
    new Promise<boolean>((resolve) => {
      setTimeout(resolve, ms, false);
    }),
  ]);
}

const withoutQuery = (url: string): string => url.replace(/\?.*$/u, '');

/** The address of the worker that is registered for this page already, if it is MSW's. */
async function registeredUrl(url: string): Promise<string | undefined> {
  const registration = await navigator.serviceWorker.getRegistration();
  const worker = registration?.active ?? registration?.waiting ?? registration?.installing;
  const address = worker?.scriptURL;
  return address !== undefined && withoutQuery(address) === new URL(url, location.href).href
    ? address
    : undefined;
}

/**
 * Starts a Service Worker (`mockServiceWorker.js` at the root of the catalog, from `msw init`).
 *
 * All canvases that are open share one worker, and to start one can replace it. A canvas that was
 * waiting for the replaced one would wait forever, so they start one after another (a lock is shared by
 * all pages of a site), and each takes the worker that the one before it has registered.
 */
export const defaultSetup: SetupFunction = async () => {
  const { setupWorker } = await import('msw/browser');
  const worker = setupWorker();
  const url = workerUrl();
  const start = (address: string): Promise<unknown> =>
    worker.start({ ...startOptions, serviceWorker: { url: address } });
  // Such as a sandboxed frame (src/story/run/closedPage.ts). MSW then answers from inside of the page
  if (!('serviceWorker' in navigator)) {
    await start(url);
    // Unit tests have none either, and intercept `fetch` on purpose
    if (isPreviewPage())
      console.warn(
        'This page can have no service worker: MSW answers only `fetch` and `XMLHttpRequest`. Images and style sheets, and code that has kept `fetch` in a variable before the first story, reach the real network.',
      );
    return worker;
  }
  keepRegistered();
  await navigator.locks.request('soroe/msw', async () => {
    const registered = await registeredUrl(url);
    let isStarted = await finished(
      start(registered ?? url),
      registered === undefined ? DOWNLOAD_MS : ANSWER_MS,
    );
    // A worker can still be on its way out: the one of a page that did not keep it (MSW without this
    // addon does not). This page may then be given that same worker, and as a worker only takes over
    // pages when it is new, every request would go to the real network. Another address makes it a new one.
    // (With a worker registered and no control, the page was reloaded past it: MSW reloads it again.)
    if (isStarted && (registered !== undefined || navigator.serviceWorker.controller !== null))
      return;
    // The new start may never be answered either, and every canvas behind this lock would wait with it:
    // it is given up and tried again at an address nothing has used.
    isStarted = false;
    // oxlint-disable-next-line no-restricted-syntax -- one after another: each replaces the one before
    for (let n = 0; !isStarted && n < TRIES; n += 1) {
      // oxlint-disable-next-line no-await-in-loop -- as above
      await finished(Promise.resolve(worker.stop()), STOP_MS);
      // oxlint-disable-next-line no-await-in-loop -- the same
      isStarted = await finished(
        start(`${url}?new${n === 0 ? '' : String(Date.now())}`),
        ANSWER_MS,
      );
    }
    if (!isStarted)
      console.warn('The service worker of MSW does not answer: requests go to the real network.');
  });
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
