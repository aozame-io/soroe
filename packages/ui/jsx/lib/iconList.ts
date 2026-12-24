/** The icons to choose from: reads the data of the icon picker (./iconData/) and searches it. */
import { fold, searchNamed } from './namedSearch';

/** What the user chose, to keep and to give to a `PickedIcon`: plain text, also for a database. */
export type IconValue = {
  /** The name of the component in `@soroe/icons`: `StarIcon`. */
  name: string;
  /** Left out, a `PickedIcon` has the style of the theme. */
  iconStyle?: IconStyle | undefined;
  /** Any CSS color. `currentColor` is the color of the text around the icon. */
  color?: string | undefined;
};

export type ListedIcon = {
  /** `StarIcon` */
  name: string;
  /** In the language of the picker. */
  title: string;
  group: string;
  /** What a search looks at: the names and the search words of every language read, folded. */
  words: readonly string[];
};

export const ICON_STYLES = ['line', 'solid', 'duotone', 'sharp', 'thin', 'bold'] as const;
export type IconStyle = (typeof ICON_STYLES)[number];

/** The color of the text around the icon. */
export const TEXT_COLOR = 'currentColor';

/**
 * In the middle between light and dark, so that each has 3:1 on the surfaces of both themes: an icon
 * keeps its color when the app turns dark.
 */
export const ICON_COLORS = [
  { name: 'red', value: '#e03e3e' },
  { name: 'orange', value: '#c9660a' },
  { name: 'yellow', value: '#a87b00' },
  { name: 'green', value: '#2b8a4b' },
  { name: 'blue', value: '#3178d8' },
  { name: 'purple', value: '#9065da' },
  { name: 'pink', value: '#d0428f' },
] as const;

type Look = { solid: number; tone: number; stroke: number; cap: string; join: string };
const LINE: Look = { solid: 0, tone: 0, stroke: 1.3, cap: 'round', join: 'round' };
const LOOKS: Record<IconStyle, Look> = {
  line: LINE,
  solid: { ...LINE, solid: 1 },
  duotone: { ...LINE, tone: 0.2 },
  sharp: { ...LINE, cap: 'square', join: 'miter' },
  thin: { ...LINE, stroke: 0.9 },
  bold: { ...LINE, stroke: 1.8 },
};

/**
 * The variables of a style, on an icon or on an element around icons. Each style sets all of them, so
 * that it looks the same in a theme that has a style of its own. A style that is none, as a kept value
 * may have, sets nothing and leaves that of the theme.
 */
export const iconStyleVars = (style: IconStyle): Record<string, string> =>
  Object.fromEntries(
    Object.entries(Object.hasOwn(LOOKS, style) ? LOOKS[style] : {}).map(([name, value]) => [
      `--soroe-icon-${name}`,
      String(value),
    ]),
  );

/** The name of the drawing of an icon: `StarIcon` → `star`. */
export const drawingOf = (name: string): string =>
  `${name.charAt(0).toLowerCase()}${name.slice(1).replace(/Icon$/u, '')}`;

/** The lines of a language: the name of the icon → its title and its search words. */
const read = (text: string): Map<string, string[]> =>
  new Map(
    text
      .trim()
      .split('\n')
      .map((line) => line.split('|'))
      .map(([key = '', ...said]) => [key, said]),
  );

/**
 * The icons with their names. `english` has their order and groups; `own` has the names that are shown,
 * and the English ones then only add words to search for.
 */
export function readIcons(english: string, own?: string): ListedIcon[] {
  const names = own === undefined ? undefined : read(own);
  let group = '';
  return [...read(english)].flatMap(([key, said]): ListedIcon[] => {
    if (key.startsWith('# ')) {
      group = key.slice(2);
      return [];
    }
    const all = [...(names?.get(key) ?? []), ...said];
    return [{ name: `${key}Icon`, title: all[0] ?? key, group, words: all.map(fold) }];
  });
}

/** The icons that fit all words of a search, the best first. The name of a component finds it, too. */
export function searchIcons(all: readonly ListedIcon[], query: string): ListedIcon[] {
  const name = query.trim().toLowerCase();
  return searchNamed(all, query, (icon) => icon.name.toLowerCase() === name);
}
