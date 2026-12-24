/**
 * Loads the icons to choose from when a picker or a chosen icon first shows: an app that has neither
 * never loads them. A chosen icon needs the drawings alone; a picker also the names in its language.
 */
import { drawingOf, readIcons, type ListedIcon } from './iconList';
import { loadOnce } from './loadOnce';

export type IconDrawings = {
  LINE: Readonly<Record<string, string>>;
  SOLID: Readonly<Record<string, string>>;
};
/**
 * The drawings of an icon by its name, and none for a name that is not there: it can come back from a
 * database, so `ConstructorIcon` must not find what every object has.
 */
export function drawnBy(
  { LINE, SOLID }: IconDrawings,
  name: string,
): { line: string; filled: string | undefined } {
  const key = drawingOf(name);
  return {
    line: (Object.hasOwn(LINE, key) ? LINE[key] : undefined) ?? '',
    filled: Object.hasOwn(SOLID, key) ? SOLID[key] : undefined,
  };
}
export type IconSet = { all: readonly ListedIcon[]; drawings: IconDrawings };
/** The languages the names and search words come in. Any other locale gets English. */
export type IconLanguage = 'en' | 'ja' | 'zh';

let here: IconDrawings | undefined;
/** The drawings, if they are loaded already: a chosen icon then shows at once. */
export const drawingsHere = (): IconDrawings | undefined => here;

const readDrawings = /* @__PURE__ */ loadOnce(async (): Promise<IconDrawings> => {
  here = await import('./iconData/drawings');
  return here;
});
export const loadDrawings = (): Promise<IconDrawings> => readDrawings(undefined);

const OWN: Record<IconLanguage, () => Promise<{ NAMES: string } | undefined>> = {
  en: () => Promise.resolve(undefined),
  ja: () => import('./iconData/ja'),
  zh: () => import('./iconData/zh'),
};

/** The icons with their names in a language, loaded once. */
export const loadIcons = /* @__PURE__ */ loadOnce(
  async (language: IconLanguage): Promise<IconSet> => {
    const [drawings, english, own] = await Promise.all([
      loadDrawings(),
      import('./iconData/en'),
      OWN[language](),
    ]);
    return { all: readIcons(english.NAMES, own?.NAMES), drawings };
  },
);
