/**
 * Writes the English names of the icon picker of Soroe UI (packages/ui/jsx/lib/iconData/en.ts) from the
 * comments of packages/icons/src/icons.ts: `mise run ui:icons`. Run it after an icon was added or its
 * words were changed; a test says when it was forgotten. The Japanese and Chinese names are written by
 * hand, beside it.
 */
import { join } from 'node:path';

import { listIcons, type ListedIcon } from '../packages/icons/list';

export const FILE = join(import.meta.dir, '../packages/ui/jsx/lib/iconData/en.ts');

/** `ArrowUpDownIcon` → `Arrow up down`, `Rotate3dIcon` → `Rotate 3d`. */
const nameOf = (component: string): string => {
  const words = component.replaceAll(/(?<=[a-z])(?=[A-Z\d])/gu, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

/** `Find, look, magnifier.` → `find|look|magnifier` */
const wordsOf = (comment: string): string =>
  comment.replace(/\.$/u, '').toLowerCase().split(/[,:] /u).join('|');

const lineOf = ({ name, words }: ListedIcon): string => {
  const component = name.replace(/Icon$/u, '');
  return `${component}|${nameOf(component)}|${wordsOf(words)}`;
};

export function englishNames(icons: readonly ListedIcon[]): string {
  const groups = Map.groupBy(icons, ({ group }) => group);
  const lines: string[] = [];
  groups.forEach((inGroup, group) => {
    lines.push(`# ${group.toLowerCase().split(' ')[0] ?? ''}`, ...inGroup.map(lineOf));
  });
  return `/**
 * The icons of the picker in their order and groups (\`# <group>\`), with the names and the search words in
 * English: \`<component without Icon>|<name>|<search word>|…\`. Written by scripts/iconNames.ts from the
 * comments of packages/icons/src/icons.ts: do not edit, run \`mise run ui:icons\`.
 */
export const NAMES = \`
${lines.join('\n')}
\`;
`;
}

if (import.meta.main) await Bun.write(FILE, englishNames(await listIcons()));
