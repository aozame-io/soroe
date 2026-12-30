/** msw addon: the service worker outlives the page that started it, for the next page. */

/**
 * Keeps the worker registered when this page goes away. MSW tells the worker that the page has closed,
 * and with no other page open the worker unregisters itself. On a reload the next page is on its way by
 * then: what it loads through that worker fails, and its start needs a new worker, which the browser
 * holds back until the old one has finished every request (a mock with `delay('infinite')` never does).
 * A worker that stays is there for the next page at once, and passes requests on while nobody mocks.
 */
export function keepRegistered(): void {
  addEventListener(
    'pagehide',
    (event: Event) => {
      // The page can come back as it was, and MSW leaves it alone too
      if ('persisted' in event && event.persisted === true) return;
      // MSW sends it after this event, and nothing else of this page runs any more
      const { prototype } = ServiceWorker;
      // oxlint-disable-next-line typescript/unbound-method -- called with the worker as `this` below
      const { postMessage: send } = prototype;
      Reflect.set(prototype, 'postMessage', function (this: ServiceWorker, ...args: unknown[]) {
        // MSW 3 and MSW 2
        if (args[0] !== 'CLIENT_CLOSE' && args[0] !== 'CLIENT_CLOSED')
          Reflect.apply(send, this, args);
      });
    },
    // Before MSW's own listener
    { capture: true },
  );
}
