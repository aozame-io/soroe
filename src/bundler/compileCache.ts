/**
 * The compile cache: what soroe's own per-file compilers (Vue SFCs, Svelte components, MDX pages)
 * produced, kept in `node_modules/.cache/soroe/compile` so that a build or dev start with the same
 * sources reads it back instead of compiling again (Storybook's webpack builder keeps its cache
 * in `node_modules/.cache` too).
 *
 * An entry is found by its file's path and text, what compiled it (soroe's version, the compiler's
 * options) and the project's lockfile, so upgrading any package starts afresh. Project files the
 * compiler read on the side (a Vue component's imported props type) are listed with the entry and
 * checked before it is used. Without a lockfile (or with `SOROE_COMPILE_CACHE=off`) nothing is
 * cached. `soroe build` removes the entries it did not use, so the folder holds one build's worth.
 */
import { mkdir, readdir, rename, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { Loader } from 'bun';

import { isRecord, stringOr } from '../guards';
import { PACKAGE_JSON } from '../ownPaths';

/** A project file a compile read: its text's hash, or null where it did not exist. */
type Dep = [path: string, hash: string | null];
/** Bundler `onLoad` output. */
export type Compiled = { contents: string; loader: Loader };

/** The loaders soroe's compilers answer with. */
const LOADERS = new Set<string>(['js', 'ts', 'css']);
const isLoader = (v: unknown): v is Loader => typeof v === 'string' && LOADERS.has(v);

const LOCKFILES = ['bun.lock', 'bun.lockb', 'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'];

/** Hash of a file's bytes, or null if it can't be read. */
async function fileHash(path: string): Promise<string | null> {
  try {
    return Bun.hash(await Bun.file(path).bytes()).toString(36);
  } catch {
    return null;
  }
}

/** The project's lockfile (in its folder or a workspace root above), hashed; undefined if none. */
async function lockHash(root: string): Promise<string | undefined> {
  // oxlint-disable-next-line no-restricted-syntax -- climbs from folder to folder, and stops at the first lockfile
  for (let dir = root; ; dir = dirname(dir)) {
    // oxlint-disable-next-line no-restricted-syntax -- 見つかるまで 1 つずつ（ふつうは最初のフォルダーにある）
    for (const name of LOCKFILES) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const hash = await fileHash(join(dir, name));
      if (hash !== null) return hash;
    }
    if (dirname(dir) === dir) return undefined;
  }
}

export type CompileCache = {
  /** The entry for these key parts if every file it lists is unchanged. */
  get: (parts: readonly string[]) => Promise<Compiled | undefined>;
  set: (parts: readonly string[], value: Compiled, deps?: readonly Dep[]) => Promise<void>;
};

/** Keys used by this process, per cache folder (what `pruneCompileCache` keeps). */
const used = new Map<string, Set<string>>();
const caches = new Map<string, Promise<CompileCache | undefined>>();

export const compileCacheDir = (root: string): string =>
  join(root, 'node_modules', '.cache', 'soroe', 'compile');

async function depsUnchanged(deps: unknown): Promise<boolean> {
  if (!Array.isArray(deps)) return false;
  const now = await Promise.all(
    deps.map(async (d: unknown) =>
      Array.isArray(d) && typeof d[0] === 'string' ? (await fileHash(d[0])) === d[1] : false,
    ),
  );
  return now.every(Boolean);
}

async function open(root: string): Promise<CompileCache | undefined> {
  if (process.env['SOROE_COMPILE_CACHE'] === 'off') return undefined;
  const lock = await lockHash(root);
  if (lock === undefined) return undefined;
  const pkg: unknown = await Bun.file(PACKAGE_JSON).json();
  const version = isRecord(pkg) ? stringOr(pkg['version'], '') : '';
  const dir = compileCacheDir(root);
  const keys = used.get(dir) ?? new Set<string>();
  used.set(dir, keys);
  const keyOf = (parts: readonly string[]): string => {
    const h = new Bun.CryptoHasher('sha256');
    [version, lock, ...parts].forEach((p) => {
      h.update(`${p.length}:${p}`);
    });
    return h.digest('hex');
  };
  return {
    async get(parts) {
      const key = keyOf(parts);
      keys.add(key);
      let entry: unknown;
      try {
        entry = await Bun.file(join(dir, `${key}.json`)).json();
      } catch {
        return undefined;
      }
      if (!isRecord(entry) || !isRecord(entry['value'])) return undefined;
      const { contents, loader } = entry['value'];
      if (typeof contents !== 'string' || !isLoader(loader)) return undefined;
      return (await depsUnchanged(entry['deps'])) ? { contents, loader } : undefined;
    },
    async set(parts, value, deps = []) {
      const key = keyOf(parts);
      keys.add(key);
      const file = join(dir, `${key}.json`);
      // written aside and renamed, so a reader never sees half an entry
      const tmp = `${file}.${process.pid}.tmp`;
      try {
        await mkdir(dir, { recursive: true });
        await Bun.write(tmp, JSON.stringify({ deps, value }));
        await rename(tmp, file);
      } catch {
        // a cache that can't be written (read-only node_modules) only costs the next compile
        await rm(tmp, { force: true }).catch(() => undefined);
      }
    },
  };
}

/** The compile cache of the project at `root` (undefined without a lockfile). */
export function compileCache(root: string): Promise<CompileCache | undefined> {
  let found = caches.get(root);
  if (found === undefined) {
    found = open(root);
    caches.set(root, found);
  }
  return found;
}

/**
 * Compiles through the cache: `compile` runs on a miss and calls `read(path)` for each project
 * file it read besides the one compiled (those are hashed and checked on later hits).
 */
export async function cached(
  root: string,
  parts: readonly string[],
  compile: (read: (path: string) => void) => Compiled | Promise<Compiled>,
): Promise<Compiled> {
  const cache = await compileCache(root);
  const hit = await cache?.get(parts);
  if (hit !== undefined) return hit;
  const paths = new Set<string>();
  const value = await compile((path) => {
    if (!path.includes('/node_modules/')) paths.add(path);
  });
  if (cache !== undefined) {
    const deps = await Promise.all(
      [...paths].toSorted().map(async (p): Promise<Dep> => [p, await fileHash(p)]),
    );
    await cache.set(parts, value, deps);
  }
  return value;
}

/**
 * A file of another cache that lives in the same folder (docgen/packageCache.ts), so that one folder
 * holds everything a CI keeps between runs. `name` is kept when the folder is pruned.
 */
export function compileCacheFile(root: string, name: string): string | undefined {
  if (process.env['SOROE_COMPILE_CACHE'] === 'off') return undefined;
  const dir = compileCacheDir(root);
  const keys = used.get(dir) ?? new Set<string>();
  used.set(dir, keys);
  keys.add(name);
  return join(dir, `${name}.json`);
}

/** After a build: removes the entries of `root`'s cache that this process did not use. */
export async function pruneCompileCache(root: string): Promise<void> {
  const dir = compileCacheDir(root);
  const keys = used.get(dir);
  if (keys === undefined) return;
  const names = await readdir(dir).catch((): string[] => []);
  await Promise.all(
    names
      .filter((n) => !keys.has(n.replace(/\.json$/u, '')))
      .map((n) => rm(join(dir, n), { force: true })),
  );
}

/** Forgets what this process opened (tests). */
export function resetCompileCache(): void {
  caches.clear();
  used.clear();
}
