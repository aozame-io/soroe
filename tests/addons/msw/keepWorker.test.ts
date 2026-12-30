/** A page that goes away leaves the worker of the mocks registered (src/ui/addons/msw/keepWorker.ts). */
import { afterAll, expect, test } from 'bun:test';

import { keepRegistered } from '../../../src/ui/addons/msw/keepWorker';

const got: unknown[] = [];
class FakeServiceWorker {
  postMessage(message: unknown): void {
    got.push(message);
  }
}
const before = Object.getOwnPropertyDescriptor(globalThis, 'ServiceWorker');
Object.defineProperty(globalThis, 'ServiceWorker', {
  value: FakeServiceWorker,
  configurable: true,
});
afterAll(() => {
  if (before === undefined) Reflect.deleteProperty(globalThis, 'ServiceWorker');
  else Object.defineProperty(globalThis, 'ServiceWorker', before);
});

/** What MSW 3 and MSW 2 say when a page leaves, and a message that is not about leaving. */
const ALL = ['CLIENT_CLOSE', 'CLIENT_CLOSED', 'KEEPALIVE_REQUEST'];
const worker = new FakeServiceWorker();
const received = (): unknown[] => {
  got.length = 0;
  ALL.forEach((message) => {
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker's takes none
    worker.postMessage(message);
  });
  return [...got];
};

test('the worker hears nothing of a page that goes away, so it does not unregister itself', () => {
  keepRegistered();
  expect(received()).toEqual(ALL);
  // Into the back/forward cache: the page can come back
  dispatchEvent(Object.assign(new Event('pagehide'), { persisted: true }));
  expect(received()).toEqual(ALL);
  dispatchEvent(new Event('pagehide'));
  expect(received()).toEqual(['KEEPALIVE_REQUEST']);
});
