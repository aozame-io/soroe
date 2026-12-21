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

export function createLoader(importers: Record<string, () => Promise<CsfModule>>) {
  const modules = new Map<string, Promise<CsfModule>>();
  return (importPath: string): Promise<CsfModule> => {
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
  };
}

/** Every CSF file with the entry's title contributes stories to its docs page (the first one owns the meta). */
export async function loadTitleModules(
  index: StoryIndex,
  entry: IndexEntry,
  load: (importPath: string) => Promise<CsfModule>,
): Promise<Map<string, CsfModule>> {
  const others = Object.values(index.entries)
    .filter((e) => e.title === entry.title && e.type === 'story')
    .map((e) => e.importPath);
  const unique = [...new Set([entry.importPath, ...others])];
  const loaded = await Promise.all(unique.map((p) => load(p)));
  return new Map(unique.map((p, i) => [p, loaded[i] ?? {}]));
}
