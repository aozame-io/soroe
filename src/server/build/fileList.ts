import { readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

import { FILES_FILE } from '../../ui/addons/export/shared';

/**
 * With the export addon, the catalog can hand itself out as an archive: for that it needs the names of
 * all its files, those copied from `staticDirs` included.
 */
export async function writeFileList(outDir: string): Promise<void> {
  const all = await readdir(outDir, { recursive: true, withFileTypes: true });
  const files = all
    .filter((entry) => entry.isFile())
    .map((entry) => relative(outDir, join(entry.parentPath, entry.name)).split(sep).join('/'));
  // The list itself too: a copy of the catalog can then hand itself out again
  await Bun.write(join(outDir, FILES_FILE), JSON.stringify([...files, FILES_FILE].toSorted()));
}
