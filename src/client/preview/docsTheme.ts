/** The colors of docs pages. */
import { unwrapFactory } from '../../csf/factoryTags';
import { isRecord } from '../../guards';
import { type ColorMode, themes, themeToCssVars, type ThemeVars, toTheme } from '../../theming';
import type { Globals } from '../../types';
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

function draw(): void {
  const el = mustFind('#docs-root');
  for (const k of THEME_VARS) el.style.removeProperty(k);
  const mode = own?.base ?? uiMode;
  // Light and nothing set: the project's own page shows
  if (own === undefined && mode === 'light') delete el.dataset['soroeTheme'];
  else el.dataset['soroeTheme'] = mode;
  if (own !== undefined)
    for (const [k, v] of Object.entries(themeToCssVars(own))) el.style.setProperty(k, v);
  el.style.colorScheme = own === undefined && mode === 'light' ? '' : mode;
}

/**
 * `parameters.docs.theme` (a theme from `@soroe/soroe/theming`) colors docs pages; later layers win.
 * Without one they are light or dark as the catalog UI is. (Storybook leaves them light.)
 */
export const docsTheme = {
  apply(...layers: unknown[]): void {
    own = toTheme(layers.map((l) => docsThemeOf(l)).findLast((t) => t !== undefined));
    draw();
  },
  follow(mode: ColorMode): void {
    if (mode === uiMode) return;
    uiMode = mode;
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
