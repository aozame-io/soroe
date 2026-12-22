/** Global holding the selected theme name (same as Storybook's themes addon). */
export const THEME_GLOBAL = 'theme';
/** Event the theme decorators send so the manager knows which themes exist (Storybook's name). */
export const THEMES_EVENT = 'storybook/themes/REGISTER_THEMES';

export type ThemesConfig = { themes: string[]; defaultTheme: string | undefined };

const nameOfMode = (mode: string): RegExp => new RegExp(`^${mode}(?:[ _-]?(?:mode|theme))?$`, 'iu');
const MODES = { light: nameOfMode('light'), dark: nameOfMode('dark') };

/**
 * The light and the dark one, when a menu has just these two. The toolbar then shows a button that
 * switches between them instead of a list.
 */
export function lightAndDark<T extends { value: unknown; title: string }>(
  items: readonly T[],
): { light: T; dark: T } | undefined {
  if (items.length !== 2) return undefined;
  const find = (mode: RegExp): T | undefined =>
    items.find(({ value, title }) => mode.test(String(value)) || mode.test(title));
  const light = find(MODES.light);
  const dark = find(MODES.dark);
  return light === undefined || dark === undefined ? undefined : { light, dark };
}
