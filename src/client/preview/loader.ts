/** Fetches the story index and lazily imports CSF modules through the generated importers. */
import type { CsfModule } from '../../compose';
import { isRecord } from '../../guards';
import type { IndexEntry, StoryIndex } from '../../types';

function isIndexEntry(v: unknown): v is IndexEntry {
  return (
    isRecord(v) &&
    typeof v['id'] === 'string' &&
    typeof v['title'] === 'string' &&
    typeof v['name'] === 'string' &&
    typeof v['importPath'] === 'string' &&
    (v['type'] === 'story' || v['type'] === 'docs')
  );
}

function isStoryIndex(v: unknown): v is StoryIndex {
  return (
    isRecord(v) &&
    v['v'] === 1 &&
    isRecord(v['entries']) &&
    Object.values(v['entries']).every((e) => isIndexEntry(e))
  );
}

export async function fetchIndex(url = './index.json'): Promise<StoryIndex> {
  const res = await fetch(url, { cache: 'no-store' });
  const data: unknown = await res.json();
  if (!isStoryIndex(data)) throw new Error(`${url} is not a valid story index`);
  return data;
}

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
