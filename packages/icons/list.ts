/** The icons with the group and the words that src/icons.ts gives them, for the types and the guide. */
import { join } from 'node:path';

import { parts } from './parts';
// oxlint-disable-next-line import/no-namespace -- 全部のアイコンを並べるため
import * as drawings from './src/drawings';
// oxlint-disable-next-line import/no-namespace -- 塗りの絵があるものを見るため
import * as solids from './src/drawings.solid';

export type ListedIcon = {
  /** The component: `SearchIcon`. */
  name: string;
  group: string;
  /** What people may look for: `Find, look, magnifier.` */
  words: string;
  d: string;
  /** What the solid icon (`SearchSolidIcon`) draws: its own drawing, or the same one, filled. */
  solid: string;
};

const paths = new Map(Object.entries(drawings));
const filled = new Map(Object.entries(solids));

export async function listIcons(): Promise<ListedIcon[]> {
  // `dirname`, not `dir`: Vite, which bundles this for the site, knows only that one
  const source = await Bun.file(join(import.meta.dirname, 'src/icons.ts')).text();
  let group = '';
  const icons: ListedIcon[] = [];
  const entries =
    /^\/\/ (?<group>.+)$|^\/\*\* (?<words>.+) \*\/\nexport const (?<name>\w+): Icon = \(props\) => svg\(d\.(?<key>\w+), props(?:, false, s\.\k<key>)?\);$/gmu;
  [...source.matchAll(entries)].forEach(({ groups }) => {
    const { name, words, key } = groups ?? {};
    if (name === undefined || words === undefined || key === undefined) {
      group = groups?.['group'] ?? group;
    } else {
      const d = paths.get(key) ?? '';
      icons.push({ name, group, words, d, solid: filled.get(key) ?? d });
    }
  });
  return icons;
}

/** The name of the solid icon: `SearchSolidIcon`. */
export const solidName = (name: string): string => name.replace(/Icon$/u, 'SolidIcon');

/** The icon as a file: dark on white, to be seen on any page. */
export function picture(d: string, solid = false): string {
  const { shapes, lines } = parts(d);
  const fill = `fill="#000" fill-opacity="${solid ? '1' : '0'}" fill-rule="evenodd"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 16 16" fill="none" stroke="#000" stroke-width="${solid ? '1.6' : '1.3'}" stroke-linecap="round" stroke-linejoin="round" style="background:#fff">${shapes === '' ? '' : `<path d="${shapes}" ${fill}/>`}${lines === '' ? '' : `<path d="${lines}"/>`}</svg>`;
}
