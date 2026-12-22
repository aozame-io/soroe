/** The icons with the group and the words that src/icons.ts gives them, for the types and the guide. */
import { join } from 'node:path';

// oxlint-disable-next-line import/no-namespace -- 全部のアイコンを並べるため
import * as drawings from './src/drawings';

export type ListedIcon = {
  /** The component: `SearchIcon`. */
  name: string;
  group: string;
  /** What people may look for: `Find, look, magnifier.` */
  words: string;
  d: string;
};

const paths = new Map(Object.entries(drawings));

export async function listIcons(): Promise<ListedIcon[]> {
  // `dirname`, not `dir`: Vite, which bundles this for the site, knows only that one
  const source = await Bun.file(join(import.meta.dirname, 'src/icons.ts')).text();
  let group = '';
  const icons: ListedIcon[] = [];
  const parts =
    /^\/\/ (?<group>.+)$|^\/\*\* (?<words>.+) \*\/\nexport const (?<name>\w+): Icon = \(props\) => svg\(d\.(?<key>\w+), props\);$/gmu;
  for (const { groups } of source.matchAll(parts)) {
    const { name, words, key } = groups ?? {};
    if (name === undefined || words === undefined || key === undefined) {
      group = groups?.['group'] ?? group;
    } else icons.push({ name, group, words, d: paths.get(key) ?? '' });
  }
  return icons;
}

/** The icon as a file: dark lines on white, to be seen on any page. */
export const picture = (d: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 16 16" fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" style="background:#fff"><path d="${d}"/></svg>`;
