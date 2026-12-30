/** White or off-white: the shade of the built-in light colors, which the user of a catalog chooses. */
import { type ColorMode, themes, type ThemeVars } from '../../theming';

/** The two grounds of the light UI, a setting of the user: `off-white` is the base theme's. */
export type LightShade = 'off-white' | 'white';

/** What is different in white. Behind stories in the dark UI too. */
const WHITE: Record<ColorMode, Partial<ThemeVars>> = {
  light: {
    colorPrimary: '#5b5bd6',
    colorSecondary: '#5b5bd6',
    appBg: '#f6f7f9',
    appHoverBg: '#f0f2f5',
    appPreviewBg: '#ffffff',
    appBorderColor: '#e3e6ea',
    textMutedColor: '#4c525b',
    barTextColor: '#4c525b',
    barSelectedColor: '#5b5bd6',
    barBg: '#ffffff',
    buttonBorder: '#e3e6ea',
    booleanBg: '#7f8691',
    booleanSelectedBg: '#5b5bd6',
    inputBorder: '#7f8691',
  },
  dark: { appPreviewBg: '#ffffff' },
};

/** A theme in the shade the user chose. What the project set itself stays. */
export function inShade(theme: ThemeVars, shade: LightShade): ThemeVars {
  if (shade !== 'white') return theme;
  const base: Record<string, unknown> = themes[theme.base];
  const own: Record<string, unknown> = theme;
  const changed = Object.entries(WHITE[theme.base]).filter(([k]) => own[k] === base[k]);
  return { ...theme, ...Object.fromEntries(changed) };
}
