/**
 * The CSS custom properties for the sizes and the icons that a theme of the catalog UI sets. Apart from
 * the colors (`themeToCssVars`), which docs pages take too: these are for the catalog UI alone.
 */
import type { ThemeVars } from '../theming';

const px = (n: number): string => `${n}px`;

const TEXT = { s: 12, m: 14, l: 16, xl: 20, '2xl': 32 };
const SPACE = { '2xs': 0.5, xs: 1, s: 1.5, m: 2, l: 3, xl: 4, '2xl': 6, '3xl': 8 };
const CONTROL = { s: -4, m: 0, l: 4, xl: 12 };
const CONTROL_M = 28;
/** What packages/ui/src/tokens/touch.css adds where the finger is the pointer. */
const TOUCH = 8;

const round = (n: number): number => Math.round(n * 10) / 10;

/** How strongly a two-tone icon is filled behind its lines. */
const DUOTONE = 0.2;

/** The variables that `@soroe/icons` and the icons of Soroe UI read. */
function iconVars(t: ThemeVars): Record<string, string> {
  const vars: Record<string, string> = {};
  if (t.iconStyle !== undefined) {
    vars['--soroe-icon-solid'] = t.iconStyle === 'solid' ? '1' : '0';
    vars['--soroe-icon-tone'] = String(t.iconStyle === 'duotone' ? DUOTONE : 0);
  }
  if (t.iconCorners !== undefined) {
    vars['--soroe-icon-cap'] = t.iconCorners === 'sharp' ? 'square' : 'round';
    vars['--soroe-icon-join'] = t.iconCorners === 'sharp' ? 'miter' : 'round';
  }
  if (t.iconStroke !== undefined) vars['--soroe-icon-stroke'] = String(t.iconStroke);
  return vars;
}

/**
 * CSS custom properties for the sizes a theme sets (`fontSize`, `spacing`, `controlHeight`,
 * `smallBorderRadius`, `pillBorderRadius`) and for its icons (`iconStyle`, `iconCorners`,
 * `iconStroke`); nothing for those it leaves alone. They are for the catalog
 * UI: on a docs page they would reach into the stories. `touch`: controls keep the extra height
 * they have on phones and tablets.
 */
export function themeSizeVars(t: ThemeVars, touch = false): Record<string, string> {
  const vars: Record<string, string> = {};
  const { fontSize, spacing } = t;
  if (fontSize !== undefined)
    Object.entries(TEXT).forEach(([name, size]) => {
      vars[`--soroe-text-${name}`] = px(Math.round((fontSize * size) / TEXT.m));
    });
  if (spacing !== undefined)
    Object.entries(SPACE).forEach(([name, steps]) => {
      vars[`--soroe-space-${name}`] = px(round(spacing * steps));
    });
  // Larger text needs taller controls: two px for each px of text
  const control =
    t.controlHeight ?? (fontSize === undefined ? undefined : CONTROL_M + 2 * (fontSize - TEXT.m));
  if (control !== undefined)
    Object.entries(CONTROL).forEach(([name, more]) => {
      vars[`--soroe-control-${name}`] = px(
        Math.max(16, round(control + more + (touch ? TOUCH : 0))),
      );
    });
  if (t.smallBorderRadius !== undefined) vars['--soroe-radius-s'] = px(t.smallBorderRadius);
  if (t.pillBorderRadius !== undefined) vars['--soroe-radius-full'] = px(t.pillBorderRadius);
  return { ...vars, ...iconVars(t) };
}
