import { join, sep } from 'node:path';

const TEMP_FILE = /~$|\.swp$|\.tmp$/u;

/** Files the dev server's watcher skips: ignored dirs, dot dirs (but `.soroe`), editor temp files. */
export function isIgnored(root: string, ignored: string[], filename: string): boolean {
  const full = join(root, filename);
  if (ignored.some((dir) => full === dir || full.startsWith(dir + sep))) return true;
  if (filename.split(/[\\/]/u).some((s) => s.startsWith('.') && s !== '.soroe')) return true;
  return TEMP_FILE.test(full);
}
