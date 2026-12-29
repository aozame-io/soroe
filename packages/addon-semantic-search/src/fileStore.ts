/** Downloads the packed files (./pack.ts) in the browser, and keeps them there for the next visit. */
import type { GenericSchema, InferOutput } from 'valibot';

import { createEncoder } from './encoder';
import { readModelFiles } from './encoderFiles';
import { FileList, readJson } from './model/values';

type FileStore = {
  bytes: (kind: string) => Promise<Uint8Array<ArrayBuffer>>;
  json: <const S extends GenericSchema>(model: S, kind: string) => Promise<InferOutput<S>>;
  encoder: () => ReturnType<typeof createEncoder>;
  /** Drops what an earlier build has left. */
  tidy: () => Promise<void>;
};

/** Browsers that keep nothing (a private window) download every time. */
async function openCache(name: string): Promise<Cache | undefined> {
  try {
    return await caches.open(name);
  } catch {
    return undefined;
  }
}

/** `home`: the folder of the files. `cacheName`: where the browser keeps them, for every catalog on this host. */
export async function openFiles(home: URL, cacheName: string): Promise<FileStore> {
  const [response, cache] = await Promise.all([
    fetch(new URL('index.json', home), { cache: 'no-cache' }),
    openCache(cacheName),
  ]);
  const list = response.ok ? readJson(FileList, await response.text()) : undefined;
  if (list === undefined) throw new Error('the files of the search cannot be read');
  const names = new Map<string, string>(Object.entries(list));

  // By name alone: the versions of a site in other folders share the model
  const keyOf = (name: string): URL => new URL(`/${name}`, home);
  const take = async (name: string): Promise<Response> => {
    const kept = await cache?.match(keyOf(name));
    if (kept !== undefined) return kept;
    const loaded = await fetch(new URL(name, home), { priority: 'low' });
    if (!loaded.ok) throw new Error(`${name}: ${String(loaded.status)}`);
    try {
      await cache?.put(keyOf(name), loaded.clone());
    } catch {
      // No room left: this visit uses what it has downloaded
    }
    return loaded;
  };
  const bytes: FileStore['bytes'] = async (kind) => {
    const { body } = await take(names.get(kind) ?? kind);
    return new Response(body?.pipeThrough(new DecompressionStream('gzip'))).bytes();
  };
  return {
    bytes,
    json: async (model, kind) => {
      const value = readJson(model, new TextDecoder().decode(await bytes(kind)));
      if (value === undefined) throw new Error(`${kind} cannot be read`);
      return value;
    },
    encoder: async () => createEncoder(await readModelFiles(bytes)),
    tidy: async () => {
      const used = new Set(names.values());
      const kept = (await cache?.keys()) ?? [];
      const old = kept.filter(({ url }) => !used.has(new URL(url).pathname.slice(1)));
      await Promise.all(
        old.map(async (request) => {
          await cache?.delete(request);
        }),
      );
    },
  };
}
