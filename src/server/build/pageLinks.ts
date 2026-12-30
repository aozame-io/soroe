import { mkdir, realpath } from 'node:fs/promises';
import { relative } from 'node:path';

/**
 * The paths a page in `dir` links `files` by. The bundler reads a page's links from where the page
 * really is, so both ends are followed through links first: the project, or its node_modules, may be
 * a link to a folder at another depth, and Soroe's own files are named by their real place.
 */
export async function linksFrom(dir: string, files: string[]): Promise<string[]> {
  await mkdir(dir, { recursive: true });
  const [from = dir, ...real] = await Promise.all(
    [dir, ...files].map((path) => realpath(path).catch(() => path)),
  );
  return real.map((file) => relative(from, file).replaceAll('\\', '/'));
}
