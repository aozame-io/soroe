/**
 * What the service worker (sw.ts) does: it keeps the files of one build of the app, so that the app opens at once and
 * without a network. A new build is fetched while the old one runs, and is there the next time the app is opened.
 */
export type Shelf = {
  /** Fetches every file of this build. */
  fill: () => Promise<void>;
  /** Drops the files of the builds before. */
  tidy: () => Promise<void>;
  /** The answer to a request: from the shelf, or from the network when it is not one of the app's files. */
  answer: (request: Request) => Promise<Response>;
};

const PREFIX = 'soroe-diagram-';

export function createShelf(build: string, files: readonly string[], store: CacheStorage): Shelf {
  const name = PREFIX + build;
  return {
    async fill() {
      const shelf = await store.open(name);
      // Past the browser's own cache, which may still hold a page of the build before
      await shelf.addAll(files.map((file) => new Request(file, { cache: 'reload' })));
    },
    async tidy() {
      const names = await store.keys();
      await Promise.all(
        names
          .filter((other) => other.startsWith(PREFIX) && other !== name)
          .map((other) => store.delete(other)),
      );
    },
    async answer(request) {
      const shelf = await store.open(name);
      return (await shelf.match(request, { ignoreSearch: true })) ?? fetch(request);
    },
  };
}
