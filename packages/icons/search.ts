/** The search of the two lists of icons: in the Soroe UI catalog, and in the guide on the site. */
import type { ListedIcon } from './list';

/** What people may type for an icon: its name, whole and in words, its comment and its group. */
const wordsOf = ({ name, words, group }: ListedIcon): string[] =>
  `${name} ${name.replaceAll(/(?<=[a-z])(?=[A-Z])/gu, ' ')} ${words} ${group}`
    .toLowerCase()
    .split(/[^a-z]+/u);

/** The icons with words that start with each of the typed ones (`arrow` is not in `narrow`), by group. */
export function findIcons(
  all: readonly ListedIcon[],
  search: string,
): Map<string, readonly ListedIcon[]> {
  const typed = search.toLowerCase().trim().split(/\s+/u);
  const found = all.filter((icon) => {
    const words = wordsOf(icon);
    return typed.every((start) => words.some((word) => word.startsWith(start)));
  });
  return Map.groupBy(found, ({ group }) => group);
}

/** The styles that the lists show. Only `solid` is another import: the others are CSS. */
export const STYLES = ['line', 'solid', 'duotone', 'sharp'] as const;
export type Style = (typeof STYLES)[number];

/** The line that the lists copy. */
export const importLine = (name: string, framework: string, style: Style = 'line'): string =>
  `import { ${name} } from '@soroe/icons/${framework}${style === 'solid' ? '/solid' : ''}';`;
