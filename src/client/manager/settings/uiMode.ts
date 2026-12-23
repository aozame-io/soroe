/**
 * Light or dark for the UI itself: the user's choice on the settings pages, else the project's
 * `setConfig({ theme })`, else the OS setting. With the dark mode addon, its saved mode is the one
 * that counts (`registry().uiMode`), so its toolbar button and the settings show the same.
 */
import { type ColorMode, themes, type ThemeVars, toTheme } from '../../../theming';
import { getConfig, registry } from '../registry';
import { store } from '../store';

export const DARK = '(prefers-color-scheme: dark)';

const osMode = (): ColorMode => (matchMedia(DARK).matches ? 'dark' : 'light');

export const isColorMode = (value: unknown): value is ColorMode =>
  value === 'light' || value === 'dark';

/** What the user chose; undefined: automatic. */
export function chosenMode(): ColorMode | undefined {
  const { uiMode } = registry();
  if (uiMode !== undefined) return uiMode.chosen();
  const stored = store.get('colorMode');
  return isColorMode(stored) ? stored : undefined;
}

/** The mode without a choice of the user (the "Automatic" entry of the settings). */
export const automaticMode = (): ColorMode =>
  registry().uiMode?.automatic() ?? toTheme(getConfig().theme)?.base ?? osMode();

export function chooseMode(mode: ColorMode | undefined): void {
  const { uiMode } = registry();
  if (uiMode === undefined) store.set('colorMode', mode ?? null);
  else uiMode.choose(mode);
}

/** The project's theme in the mode to show. In the mode it was not made for, only its brand and fonts are kept. */
export function uiTheme(): { mode: ColorMode; theme: ThemeVars | undefined } {
  const theme = toTheme(getConfig().theme);
  // The addon has put its mode into the config already
  const chosen = registry().uiMode === undefined ? chosenMode() : undefined;
  if (theme === undefined || chosen === undefined || chosen === theme.base)
    return { mode: chosen ?? theme?.base ?? osMode(), theme };
  const { brandTitle, brandUrl, brandImage, brandTarget, fontBase, fontCode } = theme;
  return {
    mode: chosen,
    theme: {
      ...themes[chosen],
      brandTitle,
      brandUrl,
      brandImage,
      brandTarget,
      fontBase,
      fontCode,
    },
  };
}
