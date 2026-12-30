/** Fetches the story index and lazily imports CSF modules through the generated importers. */
import { unknown } from '#vendor/valibot.js';

import { isRecord } from '../../shared/guards';
import { readBody } from '../../shared/model/read';
import { readOwnIndex } from '../../shared/options/catalogIndex';
import { docsStories } from '../../shared/options/docsStories';
import type { IndexEntry, StoryIndex } from '../../shared/types';
import type { CsfModule } from '../../story/run/compose';

export async function fetchIndex(url = './index.json'): Promise<StoryIndex> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${url} answered ${String(res.status)}`);
  const index = readOwnIndex(await readBody(unknown(), res));
  if (index === undefined) throw new Error(`${url} is not a valid story index`);
  return index;
}

/** Where the manager of a static build leaves the index it is loading, for the previews in its page. */
const SHARED = Symbol.for('soroe.index');
type Shared = { url: string; index: Promise<StoryIndex> };

const isShared = (v: unknown): v is Shared =>
  isRecord(v) && typeof v['url'] === 'string' && isRecord(v['index']) && 'then' in v['index'];

/** The manager's own index, which the previews it embeds read too (`embeddedIndex`). */
export function shareIndex(): Promise<StoryIndex> {
  const shared: Shared = { url: new URL('index.json', document.baseURI).href, index: fetchIndex() };
  Reflect.set(globalThis, SHARED, shared);
  return shared.index;
}

/**
 * The index for a preview that starts: the one that the manager around it is loading or has loaded,
 * so a large index is not downloaded and read twice; else (on its own page, on the dev server, in
 * another catalog's page) its own.
 */
export async function embeddedIndex(): Promise<StoryIndex> {
  try {
    const shared: unknown = Reflect.get(globalThis.parent, SHARED);
    if (isShared(shared) && shared.url === new URL('index.json', document.baseURI).href) {
      const { v, entries } = await shared.index;
      return { v, entries };
    }
  } catch {
    // a page of another origin, or the manager could not load it
  }
  return fetchIndex();
}

/** The entries of these files (of all, without `paths`) as text, to see whether they changed. */
export const entriesOf = (index: StoryIndex, paths?: Set<string>): string =>
  JSON.stringify(Object.values(index.entries).filter((e) => paths?.has(e.importPath) !== false));

export type Loader = {
  load: (importPath: string) => Promise<CsfModule>;
  /** Swap in a module the dev server hot-updated. */
  replace: (importPath: string, mod: CsfModule) => void;
};

export function createLoader(importers: Record<string, () => Promise<CsfModule>>): Loader {
  const modules = new Map<string, Promise<CsfModule>>();
  return {
    load(importPath) {
      const cached = modules.get(importPath);
      if (cached !== undefined) return cached;
      const importer = importers[importPath];
      if (importer === undefined) {
        return Promise.reject(
          new Error(`No importer for ${importPath}. Is the file matched by the "stories" glob?`),
        );
      }
      const loading = importer();
      modules.set(importPath, loading);
      return loading;
    },
    replace(importPath, mod) {
      modules.set(importPath, Promise.resolve(mod));
    },
  };
}

/** Every CSF file of the component (same title and meta id) contributes stories to its docs page (the first one owns the meta). */
export async function loadTitleModules(
  index: StoryIndex,
  entry: IndexEntry,
  load: (importPath: string) => Promise<CsfModule>,
): Promise<Map<string, CsfModule>> {
  const others = docsStories(index, entry).map((e) => e.importPath);
  const unique = [...new Set([entry.importPath, ...others])];
  const loaded = await Promise.all(unique.map((p) => load(p)));
  return new Map(unique.map((p, i) => [p, loaded[i] ?? {}]));
}
