/**
 * `@soroe/soroe/theming`: themes for the catalog UI, with the same variable names as
 * Storybook's `storybook/theming` (`create`, `themes.light` / `themes.dark` / `themes.normal`).
 *
 *   // .soroe/manager.ts
 *   import { addons } from '@soroe/soroe/manager';
 *   import { create } from '@soroe/soroe/theming';
 *   addons.setConfig({ theme: create({ base: 'dark', brandTitle: 'Acme UI', colorSecondary: '#3fb950' }) });
 *
 * Without a theme the UI follows the OS (`prefers-color-scheme`), like Storybook's "normal" theme.
 * The palettes are this project's own. Browser-safe and DOM-free.
 */
import { isRecord } from './guards';

export type ColorMode = 'light' | 'dark';

export type ThemeVars = {
  base: ColorMode;
  colorPrimary: string;
  /** Accent of the UI: selection, active tools, focus rings, switches. */
  colorSecondary: string;
  appBg: string;
  appContentBg: string;
  appHoverBg: string;
  appPreviewBg: string;
  appBorderColor: string;
  appBorderRadius: number;
  fontBase: string;
  fontCode: string;
  textColor: string;
  textInverseColor: string;
  textMutedColor: string;
  barTextColor: string;
  barHoverColor: string;
  barSelectedColor: string;
  barBg: string;
  buttonBg: string;
  buttonBorder: string;
  booleanBg: string;
  booleanSelectedBg: string;
  inputBg: string;
  inputBorder: string;
  inputTextColor: string;
  inputBorderRadius: number;
  brandTitle?: string | undefined;
  brandUrl?: string | undefined;
  brandImage?: string | undefined;
  brandTarget?: string | undefined;
  gridCellSize?: number | undefined;
  /**
   * Sizes of the catalog UI, in px. Soroe's own (Storybook's theme has none); unset keeps the default.
   * `fontSize` is the normal text (14): smaller and larger text keep their ratio to it, and controls
   * grow with it unless `controlHeight` is set.
   */
  fontSize?: number | undefined;
  /** The step all gaps and paddings are multiples of (4). */
  spacing?: number | undefined;
  /** Height of a button or field (28). The smaller and larger ones keep their distance to it. */
  controlHeight?: number | undefined;
  /** Corners of small things: rows of menus, tags, code (4). */
  smallBorderRadius?: number | undefined;
  /** Corners of pills, switches and badges (999: fully round). */
  pillBorderRadius?: number | undefined;
};

/** One theme for each mode: the catalog UI shows the one of the user's choice, else of the OS. */
export type ThemePair = { light: ThemeVars; dark: ThemeVars };

const FONT_BASE =
  "'Soroe Sans', -apple-system, blinkmacsystemfont, 'Segoe UI', roboto, 'Hiragino Sans', 'Noto Sans JP', 'Noto Sans CJK JP', 'BIZ UDPGothic', meiryo, system-ui, sans-serif";
const FONT_CODE =
  "'Soroe Mono', ui-monospace, 'SFMono-Regular', menlo, consolas, 'BIZ UDGothic', monospace";

const light: ThemeVars = {
  base: 'light',
  colorPrimary: '#5b5bd6',
  colorSecondary: '#5b5bd6',
  appBg: '#f6f7f9',
  appContentBg: '#ffffff',
  appHoverBg: '#f0f2f5',
  appPreviewBg: '#ffffff',
  appBorderColor: '#e3e6ea',
  appBorderRadius: 6,
  fontBase: FONT_BASE,
  fontCode: FONT_CODE,
  textColor: '#1d2330',
  textInverseColor: '#ffffff',
  textMutedColor: '#4c525b',
  barTextColor: '#4c525b',
  barHoverColor: '#1d2330',
  barSelectedColor: '#5b5bd6',
  barBg: '#ffffff',
  buttonBg: '#ffffff',
  buttonBorder: '#e3e6ea',
  booleanBg: '#7f8691',
  booleanSelectedBg: '#5b5bd6',
  inputBg: '#ffffff',
  inputBorder: '#7f8691',
  inputTextColor: '#1d2330',
  inputBorderRadius: 4,
};

const dark: ThemeVars = {
  base: 'dark',
  colorPrimary: '#8f8ff0',
  colorSecondary: '#8f8ff0',
  appBg: '#15171b',
  appContentBg: '#1c1f24',
  appHoverBg: '#2c2f35',
  appPreviewBg: '#ffffff',
  appBorderColor: '#3a3f48',
  appBorderRadius: 6,
  fontBase: FONT_BASE,
  fontCode: FONT_CODE,
  textColor: '#e6e8eb',
  textInverseColor: '#0f1012',
  textMutedColor: '#bbc0c8',
  barTextColor: '#bbc0c8',
  barHoverColor: '#e6e8eb',
  barSelectedColor: '#8f8ff0',
  barBg: '#1c1f24',
  buttonBg: '#24272c',
  buttonBorder: '#3a3f48',
  booleanBg: '#7f8691',
  booleanSelectedBg: '#8f8ff0',
  inputBg: '#1c1f24',
  inputBorder: '#7f8691',
  inputTextColor: '#e6e8eb',
  inputBorderRadius: 4,
};

function prefersDark(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

export const themes: { light: ThemeVars; dark: ThemeVars; readonly normal: ThemeVars } = {
  light,
  dark,
  /** Light or dark, following the OS setting at the time it is read. */
  get normal(): ThemeVars {
    return prefersDark() ? dark : light;
  },
};

/** A complete theme: the base palette with your overrides. `base` is required, as in Storybook. */
export function create(
  vars: Partial<ThemeVars> & { base: 'light' | 'dark' },
  rest: Partial<ThemeVars> = {},
): ThemeVars {
  return { ...themes[vars.base], ...rest, ...vars };
}

const SIZE_KEYS = [
  'fontSize',
  'spacing',
  'controlHeight',
  'smallBorderRadius',
  'pillBorderRadius',
] as const;
const NUMBER_KEYS = new Set<string>([
  'appBorderRadius',
  'inputBorderRadius',
  'gridCellSize',
  ...SIZE_KEYS,
]);
const STRING_KEYS = new Set([
  ...Object.keys(light).filter((k) => !NUMBER_KEYS.has(k)),
  'brandTitle',
  'brandUrl',
  'brandImage',
  'brandTarget',
]);

/** Narrows an untrusted value (from a config file) to a theme, filling gaps from its base. */
export function toTheme(value: unknown): ThemeVars | undefined {
  if (!isRecord(value) || (value['base'] !== 'light' && value['base'] !== 'dark')) return undefined;
  const picked = Object.fromEntries(
    Object.entries(value).filter(
      ([k, v]) =>
        (STRING_KEYS.has(k) && typeof v === 'string') ||
        (NUMBER_KEYS.has(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0),
    ),
  );
  return create({ ...picked, base: value['base'] });
}

/** Narrows an untrusted value to a pair of themes; each is made light or dark as its place says. */
export function toThemePair(value: unknown): ThemePair | undefined {
  if (!isRecord(value) || 'base' in value) return undefined;
  const { light: l, dark: d } = value;
  if (!isRecord(l) || !isRecord(d)) return undefined;
  const pair = { light: toTheme({ ...l, base: 'light' }), dark: toTheme({ ...d, base: 'dark' }) };
  return pair.light === undefined || pair.dark === undefined
    ? undefined
    : { light: pair.light, dark: pair.dark };
}

const COLOR_KEYS = Object.keys(light).filter(
  (k) => k !== 'base' && k !== 'fontBase' && k !== 'fontCode' && !NUMBER_KEYS.has(k),
);

/**
 * A theme in the mode it was not made for: the colors of that mode's base theme, and everything else
 * (brand, fonts, radii, sizes) as it was.
 */
export function inMode(theme: ThemeVars, mode: ColorMode): ThemeVars {
  if (theme.base === mode) return theme;
  const base: Record<string, unknown> = themes[mode];
  const colors = Object.fromEntries(COLOR_KEYS.map((k) => [k, base[k]]));
  return { ...theme, ...colors, base: mode };
}

/** Whether a theme draws the UI as its base theme does (brand aside). */
export function isPlain(theme: ThemeVars): boolean {
  const a = { ...themeToCssVars(theme), ...themeSizeVars(theme) };
  const b = themeToCssVars(themes[theme.base]);
  return (
    Object.keys(a).length === Object.keys(b).length &&
    Object.entries(a).every(([k, v]) => b[k] === v)
  );
}

const px = (n: number): string => `${n}px`;

/** CSS custom properties of the manager UI for a theme. */
export function themeToCssVars(t: ThemeVars): Record<string, string> {
  return {
    '--soroe-bg': t.appBg,
    '--soroe-surface': t.appContentBg,
    '--soroe-surface-hover': t.appHoverBg,
    '--soroe-border': t.appBorderColor,
    '--soroe-radius-m': px(t.appBorderRadius),
    '--soroe-text': t.textColor,
    '--soroe-text-muted': t.textMutedColor,
    '--soroe-accent': t.colorSecondary,
    '--soroe-accent-soft': `color-mix(in srgb, ${t.colorSecondary} ${t.base === 'dark' ? '14%' : '8%'}, transparent)`,
    '--soroe-on-accent': t.textInverseColor,
    // Soroe's own fonts stay with the stylesheet, which has others for Chinese
    ...(t.fontBase === FONT_BASE ? {} : { '--soroe-font': t.fontBase }),
    ...(t.fontCode === FONT_CODE ? {} : { '--soroe-font-mono': t.fontCode }),
    '--soroe-preview-bg': t.appPreviewBg,
    '--soroe-bar-bg': t.barBg,
    '--soroe-bar-text': t.barTextColor,
    '--soroe-bar-hover': t.barHoverColor,
    '--soroe-bar-selected': t.barSelectedColor,
    '--soroe-button-bg': t.buttonBg,
    '--soroe-button-border': t.buttonBorder,
    '--soroe-switch-off': t.booleanBg,
    '--soroe-switch-on': t.booleanSelectedBg,
    '--soroe-input-bg': t.inputBg,
    '--soroe-input-border': t.inputBorder,
    '--soroe-input-text': t.inputTextColor,
    '--soroe-radius-input': px(t.inputBorderRadius),
  };
}

const TEXT = { s: 12, m: 14, l: 16, xl: 20, '2xl': 32 };
const SPACE = { '2xs': 0.5, xs: 1, s: 1.5, m: 2, l: 3, xl: 4, '2xl': 6, '3xl': 8 };
const CONTROL = { s: -4, m: 0, l: 4, xl: 12 };
const CONTROL_M = 28;
/** What packages/ui/src/tokens/touch.css adds where the finger is the pointer. */
const TOUCH = 8;

const round = (n: number): number => Math.round(n * 10) / 10;

/**
 * CSS custom properties for the sizes a theme sets (`fontSize`, `spacing`, `controlHeight`,
 * `smallBorderRadius`, `pillBorderRadius`); nothing for those it leaves alone. They are for the catalog
 * UI: on a docs page they would reach into the stories. `touch`: controls keep the extra height
 * they have on phones and tablets.
 */
export function themeSizeVars(t: ThemeVars, touch = false): Record<string, string> {
  const vars: Record<string, string> = {};
  if (t.fontSize !== undefined)
    for (const [name, size] of Object.entries(TEXT))
      vars[`--soroe-text-${name}`] = px(Math.round((t.fontSize * size) / TEXT.m));
  if (t.spacing !== undefined)
    for (const [name, steps] of Object.entries(SPACE))
      vars[`--soroe-space-${name}`] = px(round(t.spacing * steps));
  // Larger text needs taller controls: two px for each px of text
  const control =
    t.controlHeight ??
    (t.fontSize === undefined ? undefined : CONTROL_M + 2 * (t.fontSize - TEXT.m));
  if (control !== undefined)
    for (const [name, more] of Object.entries(CONTROL))
      vars[`--soroe-control-${name}`] = px(
        Math.max(16, round(control + more + (touch ? TOUCH : 0))),
      );
  if (t.smallBorderRadius !== undefined) vars['--soroe-radius-s'] = px(t.smallBorderRadius);
  if (t.pillBorderRadius !== undefined) vars['--soroe-radius-full'] = px(t.pillBorderRadius);
  return vars;
}
