/** The colors of docs pages. */
import { unwrapFactory } from '../../shared/csf/factoryTags';
import { isRecord } from '../../shared/guards';
import type { Globals } from '../../shared/types';
import { type ColorMode, themes, themeToCssVars, type ThemeVars, toTheme } from '../../theming';
import type { LightShade } from '../common/lightShade';
import { isDarkTheme, mustFind } from './dom';

function docsThemeOf(value: unknown): unknown {
  const annotations = unwrapFactory(value);
  const params = isRecord(annotations) ? annotations['parameters'] : undefined;
  const docs = isRecord(params) ? params['docs'] : undefined;
  return isRecord(docs) ? docs['theme'] : undefined;
}

/** Everything a theme can set: with fonts of its own, which the base themes leave to the stylesheet. */
const THEME_VARS = Object.keys(
  themeToCssVars({ ...themes.light, fontBase: 'inherit', fontCode: 'inherit' }),
);

/** `parameters.docs.theme` of the page shown. */
let own: ThemeVars | undefined;
let uiMode: ColorMode = 'light';
/** The theme of the catalog UI in this mode, when the project gave one for each mode. */
let ui: ThemeVars | undefined;

function draw(): void {
  const el = mustFind('#docs-root');
  THEME_VARS.forEach((k) => {
    el.style.removeProperty(k);
  });
  const theme = own ?? ui;
  const mode = theme?.base ?? uiMode;
  // Light and nothing set: the project's own page shows
  if (theme === undefined && mode === 'light') delete el.dataset['soroeTheme'];
  else el.dataset['soroeTheme'] = mode;
  if (theme !== undefined)
    Object.entries(themeToCssVars(theme)).forEach(([k, v]) => {
      el.style.setProperty(k, v);
    });
  el.style.colorScheme = theme === undefined && mode === 'light' ? '' : mode;
}

/**
 * `parameters.docs.theme` (a theme from `@soroe/soroe/theming`) colors docs pages; later layers win.
 * Without one they are light or dark as the catalog UI is (Storybook leaves them light), and where the
 * project gave the UI a theme for each mode (a pair in `addons.setConfig({ theme })`, or the dark mode
 * addon's two), in the colors of that theme. One theme of the UI does not color them, as in Storybook.
 */
export const docsTheme = {
  apply(...layers: unknown[]): void {
    own = toTheme(layers.map((l) => docsThemeOf(l)).findLast((t) => t !== undefined));
    draw();
  },
  follow(mode: ColorMode, theme?: unknown, shade?: LightShade): void {
    // For the tokens of the whole page (scripts/vendor/palette.css)
    const html = document.documentElement;
    if (shade === 'white') html.dataset['soroeLight'] = 'white';
    else delete html.dataset['soroeLight'];
    const next = toTheme(theme);
    if (mode === uiMode && JSON.stringify(next) === JSON.stringify(ui)) return;
    uiMode = mode;
    ui = next;
    // The page of an error is Soroe's own too
    mustFind('#error-display').dataset['soroeTheme'] = mode;
    draw();
  },
  /**
   * The theme of the box behind a story: that of its components, not of the page around it. Those that
   * know no dark mode would have black text on a dark one.
   */
  behindStories: (globals: Globals): ColorMode | undefined =>
    own === undefined ? (isDarkTheme(globals) ? 'dark' : 'light') : undefined,
};
