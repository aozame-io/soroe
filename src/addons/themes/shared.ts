/** Global holding the selected theme name (same as Storybook's themes addon). */
export const THEME_GLOBAL = 'theme';
/** Event the theme decorators send so the manager knows which themes exist (Storybook's name). */
export const THEMES_EVENT = 'storybook/themes/REGISTER_THEMES';

export type ThemesConfig = { themes: string[]; defaultTheme: string | undefined };
