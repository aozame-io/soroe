/** The built catalog itself as one archive, or written into a folder (the manager half of the export addon). */
import { check, pipe } from '#vendor/valibot.js';

import { listOf } from '../../../shared/model/lists';
import { Path } from '../../../shared/model/names';
import { read, readBody } from '../../../shared/model/read';
import { FILES_FILE } from './shared';
import { zipWriter } from './zip';

/** Beside the catalog's files in the archive: a catalog does not open from a folder by a double click. */
export const HOW_TO_OPEN = 'HOW-TO-OPEN.txt';

export const howToOpen = (title: string): string =>
  [
    `${title}: a catalog built with Soroe.`,
    '',
    'Browsers do not run the scripts of a page that is opened from a folder (file://),',
    'so a double click on index.html shows an empty page. Serve the folder instead:',
    '',
    '  bunx @soroe/soroe preview -o .',
    '  npx @soroe/soroe preview -o .',
    '',
    'Any static file server does it as well, for example `npx serve .` or',
    '`python3 -m http.server`. Then open the address it prints.',
    '',
  ].join('\n');

/** A path inside the catalog: nothing that climbs out of it. */
const InnerPath = pipe(
  Path,
  check(
    (path) =>
      !path.startsWith('/') &&
      !path.includes('\\') &&
      !path.includes(':') &&
      path.split('/').every((part) => part !== '' && part !== '.' && part !== '..'),
    'expected a path inside the catalog',
  ),
);
const Files = listOf(InnerPath);

export const safePaths = (list: unknown): string[] => read(Files, list) ?? [];

/** The files of the built catalog at `base`; nothing when it has no list (a dev server, an older build). */
export async function catalogFiles(base: string): Promise<string[]> {
  try {
    const response = await fetch(new URL(FILES_FILE, base));
    if (!response.ok) return [];
    return (await readBody(Files, response)) ?? [];
  } catch {
    return [];
  }
}

const AT_ONCE = 6;

type Sink = (path: string, data: Uint8Array<ArrayBuffer>) => Promise<void>;

export type Reading = {
  /** Gets how many files are done. */
  onProgress: (done: number, of: number) => void;
  /** Stops the reading: it ends with the signal's reason, an `AbortError`. */
  signal?: AbortSignal;
};

/** Reads every file, a few at a time, and hands each to `sink`. */
async function eachFile(
  base: string,
  paths: readonly string[],
  sink: Sink,
  { onProgress, signal }: Reading,
): Promise<void> {
  let next = 0;
  let done = 0;
  // One that fails stops the others: nobody wants the rest of a catalog without it
  const failed = new AbortController();
  const either = signal === undefined ? failed.signal : AbortSignal.any([signal, failed.signal]);
  const worker = async (): Promise<void> => {
    // oxlint-disable-next-line no-restricted-syntax -- a few at a time, on purpose
    while (next < paths.length) {
      const path = paths[next] ?? '';
      next += 1;
      // Each part of the path alone: a `#` or a `?` in a file's name is a part of the name
      const url = new URL(path.split('/').map(encodeURIComponent).join('/'), base);
      // oxlint-disable-next-line no-await-in-loop -- as above
      const response = await fetch(url, { signal: either });
      if (!response.ok) throw new Error(`${path}: ${String(response.status)}`);
      // oxlint-disable-next-line no-await-in-loop
      await sink(path, new Uint8Array(await response.arrayBuffer()));
      either.throwIfAborted();
      done += 1;
      onProgress(done, paths.length);
    }
  };
  try {
    await Promise.all(Array.from({ length: AT_ONCE }, worker));
  } catch (error) {
    failed.abort();
    throw error;
  }
}

export async function zipCatalog(
  base: string,
  title: string,
  paths: readonly string[],
  reading: Reading,
): Promise<Blob> {
  const zip = zipWriter();
  await zip.add(HOW_TO_OPEN, new TextEncoder().encode(howToOpen(title)));
  await eachFile(base, paths, zip.add, reading);
  return zip.finish();
}

/** Writes the catalog's files into a folder the user picked (browsers with the File System Access API). */
export async function writeCatalog(
  folder: FileSystemDirectoryHandle,
  base: string,
  title: string,
  paths: readonly string[],
  reading: Reading,
): Promise<void> {
  const put: Sink = async (path, data) => {
    const parts = path.split('/');
    const name = parts.pop() ?? '';
    let dir = folder;
    // oxlint-disable-next-line no-restricted-syntax, no-await-in-loop -- each folder is inside the one before
    for (const part of parts) dir = await dir.getDirectoryHandle(part, { create: true });
    const file = await dir.getFileHandle(name, { create: true });
    const writable = await file.createWritable();
    await writable.write(data);
    await writable.close();
  };
  await put(HOW_TO_OPEN, new TextEncoder().encode(howToOpen(title)));
  await eachFile(base, paths, put, reading);
}
