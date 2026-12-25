/**
 * Package composition, as in Storybook: a dependency whose `package.json` has
 * `"storybook": { "url": "https://…", "title": "…" }` (a published design system) shows its catalog
 * in this one's sidebar without a line in `refs`. `refs: { '<package>': { disable: true } }` (or
 * `false`) turns one off, and any other `refs` entry with the package's name replaces it.
 */
import { dirname, join } from 'node:path';

import { isRecord, stringOr } from '../guards';
import { isRefUrl, type RefConfig } from '../options/refs';

async function readText(file: string): Promise<string | undefined> {
  try {
    return await Bun.file(file).text();
  } catch {
    return undefined;
  }
}

function parse(text: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(text);
    return isRecord(value) ? value : {};
  } catch {
    return {};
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

/** The composed catalogs of the project's direct dependencies, keyed by package name. */
export async function autoRefs(root: string): Promise<Record<string, RefConfig>> {
  // A catalog in a subfolder uses the package it belongs to; hoisted packages are further up.
  const dirs = parents(root);
  const pkg = parse((await closest(dirs, 'package.json')) ?? '');
  const names = ['dependencies', 'devDependencies'].flatMap((key) =>
    isRecord(pkg[key]) ? Object.keys(pkg[key]) : [],
  );
  const found = await Promise.all(
    [...new Set(names)].map(async (name): Promise<[string, RefConfig][]> => {
      const text = await closest(dirs, join('node_modules', name, 'package.json'));
      // Most packages have no such field: skip parsing them
      if (text?.includes('"storybook"') !== true) return [];
      const manifest = parse(text);
      const info = manifest['storybook'];
      const url = isRecord(info) ? stringOr(info['url']) : undefined;
      // another package's text: only a web address is taken from it
      if (!isRecord(info) || url === undefined || !/^https?:\/\//iu.test(url) || !isRefUrl(url))
        return [];
      return [[stringOr(manifest['name'], name), { url, title: stringOr(info['title']) }]];
    }),
  );
  return Object.fromEntries(found.flat());
}
