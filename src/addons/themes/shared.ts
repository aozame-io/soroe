/** Global holding the selected theme name (same as Storybook's themes addon). */
export const THEME_GLOBAL = 'theme';
/** Event the theme decorators send so the manager knows which themes exist. */
export const THEMES_EVENT = 'themes/config';

export type ThemesConfig = { themes: string[]; defaultTheme: string | undefined };
