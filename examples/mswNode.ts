/**
 * happy-dom has no Service Worker. Answer `parameters.msw` by intercepting `fetch` instead,
 * so the msw addon's default setup (`setupWorker` from 'msw/browser') works unchanged under bun test.
 * Not `setupServer()` from 'msw/node': since MSW 3 it listens on Node's sockets, which Bun's `fetch` does not use.
 */
import { mock } from 'bun:test';

import { FetchInterceptor } from '@mswjs/interceptors/fetch/web';
import type { AnyHandler } from 'msw';
import { defineNetwork, InterceptorSource } from 'msw/experimental';

await mock.module('msw/browser', () => ({
  setupWorker: (...handlers: AnyHandler[]) => {
    const network = defineNetwork({
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the browser build's types and the Node ones MSW expects are declared separately
      sources: [new InterceptorSource({ interceptors: [new FetchInterceptor() as never] })],
      handlers,
      onUnhandledFrame: 'bypass',
      context: { quiet: true },
    });
    return Object.assign(network, {
      start: () => network.enable(),
      stop: () => network.disable(),
    });
  },
}));
