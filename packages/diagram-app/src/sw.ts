/** The service worker. build.ts writes the name of the build and its files into it. */
import { createShelf } from './shelf';

declare const BUILD: string;
declare const FILES: readonly string[];

type Waiting = Event & { waitUntil: (work: Promise<unknown>) => void };
type Asked = Event & { request: Request; respondWith: (answer: Promise<Response>) => void };
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the types of a service worker cannot stand beside those of a page
const worker = globalThis as unknown as {
  addEventListener: ((name: 'install' | 'activate', listener: (event: Waiting) => void) => void) &
    ((name: 'fetch', listener: (event: Asked) => void) => void);
  skipWaiting: () => Promise<void>;
};

const shelf = createShelf(BUILD, FILES, caches);
const filled = async (): Promise<void> => {
  await shelf.fill();
  await worker.skipWaiting();
};
worker.addEventListener('install', (event) => {
  event.waitUntil(filled());
});
worker.addEventListener('activate', (event) => {
  event.waitUntil(shelf.tidy());
});
worker.addEventListener('fetch', (event) => {
  if (event.request.method === 'GET') event.respondWith(shelf.answer(event.request));
});
