import { type FSWatcher, watch } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

export type ProjectWatcher = { close: () => void };

/**
 * Watches `root` recursively, except the top-level entries `skip` says no to (node_modules,
 * the output and cache folders, dot folders). A recursive watch of the root registers every
 * folder under node_modules as well: 20–35 ms of the dev server's start on a large project
 * (and that many inotify watches). Instead the root is watched on its own (top-level files and
 * folders that appear later) and each top-level folder recursively.
 * `onChange` gets paths relative to `root`, as a recursive watch of the root would.
 */
export async function watchProject(
  root: string,
  skip: (name: string) => boolean,
  onChange: (filename: string) => void,
): Promise<ProjectWatcher> {
  const folders = new Map<string, FSWatcher>();
  const timers = new Set<ReturnType<typeof setTimeout>>();

  const unwatch = (name: string): void => {
    folders.get(name)?.close();
    folders.delete(name);
  };

  // Bun drops a root event that repeats the one just before it: a folder removed and created
  // again right away (`git checkout`) gives one `rename` only. Look again shortly after.
  const recheck = (name: string): void => {
    const again = async (): Promise<void> => {
      timers.delete(timer);
      await sync(name);
      if (folders.has(name)) onChange(name);
    };
    const timer = setTimeout(() => void again(), 50);
    timers.add(timer);
  };

  const sync = async (name: string): Promise<void> => {
    if (skip(name)) return;
    if (!(await isDirectory(join(root, name)))) {
      // A removed (or renamed) folder shows up here through the root's watcher.
      if (folders.has(name)) {
        unwatch(name);
        recheck(name);
      }
      return;
    }
    if (folders.has(name)) return;
    try {
      const watcher = watch(join(root, name), { recursive: true }, (_event, filename) => {
        // no file name: the folder itself went away (the root's watcher reports that)
        if (typeof filename === 'string') onChange(join(name, filename));
      });
      folders.set(name, watcher);
    } catch {
      // gone again before it could be watched
    }
  };

  const entries = await readdir(root, { withFileTypes: true });
  await Promise.all(entries.filter((e) => e.isDirectory()).map((e) => sync(e.name)));
  const top = watch(root, (_event, filename) => {
    if (typeof filename !== 'string') return;
    void sync(filename);
    onChange(filename);
  });

  return {
    close() {
      top.close();
      for (const timer of timers) clearTimeout(timer);
      for (const name of folders.keys()) unwatch(name);
    },
  };
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    const info = await stat(path);
    return info.isDirectory();
  } catch {
    return false;
  }
}
