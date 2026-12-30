/**
 * Package composition, as in Storybook: a dependency whose `package.json` has
 * `"storybook": { "url": "https://…", "title": "…" }` (a published design system) shows its catalog
 * in this one's sidebar without a line in `refs`. `refs: { '<package>': { disable: true } }` (or
 * `false`) turns one off, and any other `refs` entry with the package's name replaces it.
 */
import { dirname, join } from 'node:path';

import { dependencyNames, readPackageJson } from '../../compile/bundler/packageJson';
import { noting } from '../../shared/model/notes';
import { isRefUrl, type RefConfig } from '../../shared/options/refs';

async function readText(file: string): Promise<string | undefined> {
  try {
    return await Bun.file(file).text();
  } catch {
    return undefined;
  }
}

const parents = (dir: string): string[] => {
  const up = dirname(dir);
  return up === dir ? [dir] : [dir, ...parents(up)];
};

/** The closest file `name` in `dirs`, from the first folder on. */
async function closest(dirs: string[], name: string): Promise<string | undefined> {
  // oxlint-disable-next-line no-restricted-syntax -- 近いフォルダーから順に探し、最初に見つけたものを使う
  for (const dir of dirs) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const text = await readText(join(dir, name));
    if (text !== undefined) return text;
  }
  return undefined;
}

/**
 * The composed catalogs of the project's direct dependencies, keyed by package name. `tell` gets what
 * was cut or left out of their package.json.
 */
export async function autoRefs(
  root: string,
  tell?: (note: string) => void,
): Promise<Record<string, RefConfig>> {
  // A catalog in a subfolder uses the package it belongs to; hoisted packages are further up.
  const dirs = parents(root);
  const names = dependencyNames(readPackageJson((await closest(dirs, 'package.json')) ?? '') ?? {});
  const found = await Promise.all(
    names.map(async (name): Promise<[string, RefConfig][]> => {
      const file = join('node_modules', name, 'package.json');
      const text = await closest(dirs, file);
      // Most packages have no such field: skip parsing them
      if (text?.includes('"storybook"') !== true) return [];
      const { result, notes } = noting(() => readPackageJson(text));
      const { url, title } = result?.storybook ?? {};
      // another package's text: only a web address is taken from it
      if (url === undefined || !/^https?:\/\//iu.test(url) || !isRefUrl(url)) return [];
      notes.forEach((note) => {
        tell?.(`${file}: ${note}`);
      });
      return [[result?.name ?? name, { url, title }]];
    }),
  );
  return Object.fromEntries(found.flat());
}
