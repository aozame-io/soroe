/**
 * Light or dark for the UI itself: the user's choice on the settings pages, else the project's
 * `setConfig({ theme })` (a pair of themes leaves it open), else the OS setting. With the dark mode addon, its saved mode is the one
 * that counts (`registry().uiMode`), so its toolbar button and the settings show the same.
 */
import {
  type ColorMode,
  inMode,
  isPlain,
  type ThemeVars,
  toTheme,
  toThemePair,
} from '../../../theming';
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

/**
 * The project's theme in the mode to show. Of a pair, the one for that mode. One theme keeps its brand,
 * fonts and sizes in the mode it was not made for, and gets that mode's colors.
 */
export function uiTheme(): { mode: ColorMode; theme: ThemeVars | undefined } {
  const config = getConfig().theme;
  // The addon has put its mode into the config already
  const chosen = registry().uiMode === undefined ? chosenMode() : undefined;
  const pair = toThemePair(config);
  if (pair !== undefined) {
    const mode = chosen ?? osMode();
    return { mode, theme: pair[mode] };
  }
  const theme = toTheme(config);
  const mode = chosen ?? theme?.base ?? osMode();
  return { mode, theme: theme === undefined ? undefined : inMode(theme, mode) };
}

/**
 * What docs pages are told: the mode, and the theme of that mode when the project gave one for each
 * (a pair, or the dark mode addon's two) and it has colors of its own. One theme is for the catalog UI
 * alone, as in Storybook: docs pages get theirs from `parameters.docs.theme`.
 */
export function docsColors(): { mode: ColorMode; theme?: ThemeVars } {
  const { mode, theme } = uiTheme();
  const forBoth = registry().uiMode !== undefined || toThemePair(getConfig().theme) !== undefined;
  return !forBoth || theme === undefined || isPlain(theme) ? { mode } : { mode, theme };
}
