/**
 * `staticDirs`, as in Storybook's main.ts: folders served (dev) and copied (build) as they are,
 * at the root or under `to`: `['public', { from: './assets', to: '/assets' }]`. Without the
 * option, the project's `public/` folder is used when there is one.
 */
import { cp, mkdir, stat } from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';

import { isRecord } from '../guards';

export type StaticDirEntry = string | { from: string; to: string };
/** Absolute `from`; `to` always starts and ends with `/`. */
export type StaticDir = { from: string; to: string };

function mountPoint(to: string): string {
  const trimmed = to.replaceAll(/^\/+|\/+$/gu, '');
  return trimmed === '' ? '/' : `/${trimmed}/`;
}

/** Keeps the entries that have the right shape (config files are user input). */
export function toStaticDirEntries(value: unknown): StaticDirEntry[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.flatMap((v): StaticDirEntry[] => {
    if (typeof v === 'string') return [v];
    if (isRecord(v) && typeof v['from'] === 'string' && typeof v['to'] === 'string')
      return [{ from: v['from'], to: v['to'] }];
    return [];
  });
}

export type StaticDirsHook = (
  entries: StaticDirEntry[],
  configDir: string,
) => Promise<StaticDirEntry[]>;

/** `staticDirs(entries, options)` of a preset. A result that is not a list changes nothing. */
export function toStaticDirsHook(
  value: unknown,
  options: Record<string, unknown>,
): StaticDirsHook | undefined {
  if (typeof value !== 'function') return undefined;
  return async (entries, configDir) => {
    const out: unknown = await Reflect.apply(value, undefined, [
      entries,
      { ...options, configDir },
    ]);
    return toStaticDirEntries(out) ?? entries;
  };
}

async function isDir(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isDirectory();
  } catch {
    return false;
  }
}

/** Without the option: `public/`, when the project has it. */
export async function defaultStaticDirs(root: string): Promise<StaticDirEntry[]> {
  return (await isDir(resolve(root, 'public'))) ? ['public'] : [];
}

export async function resolveStaticDirs(
  entries: StaticDirEntry[],
  root: string,
): Promise<StaticDir[]> {
  const dirs = entries.map((e) =>
    typeof e === 'string'
      ? { from: resolve(root, e), to: '/' }
      : { from: resolve(root, e.from), to: mountPoint(e.to) },
  );
  const found = await Promise.all(dirs.map((d) => isDir(d.from)));
  dirs.forEach((d, i) => {
    if (found[i] !== true) throw new Error(`staticDirs: ${d.from} is not a directory`);
  });
  return dirs;
}

/** The file for a request path, from the first folder that has it. */
export async function staticFile(dirs: StaticDir[], pathname: string): Promise<Blob | undefined> {
  let path: string;
  try {
    path = decodeURIComponent(pathname);
  } catch {
    return undefined; // `%` that encodes nothing names no file
  }
  // oxlint-disable-next-line no-restricted-syntax -- 先に書いたフォルダが勝つので順に見る
  for (const { from, to } of dirs) {
    if (!path.startsWith(to)) continue;
    const full = resolve(from, `./${path.slice(to.length)}`);
    const file = Bun.file(full);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    if (full.startsWith(from + sep) && (await file.exists())) return file;
  }
  return undefined;
}

export async function copyStaticDirs(dirs: StaticDir[], outDir: string): Promise<void> {
  // oxlint-disable-next-line no-restricted-syntax -- 後のフォルダが前のファイルを上書きしないよう順に写す
  for (const { from, to } of dirs) {
    const target = join(outDir, to);
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await mkdir(target, { recursive: true });
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await cp(from, target, { recursive: true, force: false });
  }
}
