/**
 * `@soroe/soroe/theming`: themes for the catalog UI, with the same variable names as
 * Storybook's `storybook/theming` (`create`, `themes.light` / `themes.dark` / `themes.normal`).
 *
 *   // .soroe/manager.ts
 *   import { addons } from '@soroe/soroe/manager';
 *   import { create } from '@soroe/soroe/theming';
 *   addons.setConfig({ theme: create({ base: 'dark', brandTitle: 'Sample UI', colorSecondary: '#3fb950' }) });
 *
 * Without a theme the UI follows the OS (`prefers-color-scheme`), like Storybook's "normal" theme.
 * The palettes are this project's own. Browser-safe and DOM-free.
 */
import { isRecord } from './shared/guards';
import { themeSizeVars } from './ui/common/themeSizes';

export { themeSizeVars } from './ui/common/themeSizes';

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
   * `fontSize` is the normal text (16): smaller and larger text keep their ratio to it, and controls
   * grow with it unless `controlHeight` is set.
   */
  fontSize?: number | undefined;
  /** The step all gaps and paddings are multiples of (4). */
  spacing?: number | undefined;
  /** Height of a button or field (32). The smaller and larger ones keep their distance to it. */
  controlHeight?: number | undefined;
  /** Corners of small things: rows of menus, tags, code (4). */
  smallBorderRadius?: number | undefined;
  /** Corners of pills, switches and badges (999: fully round). */
  pillBorderRadius?: number | undefined;
  /**
   * The icons of the catalog UI. Soroe's own. `solid` fills them, `duotone` fills them lightly behind
   * their lines; unset keeps the line icons.
   */
  iconStyle?: 'line' | 'solid' | 'duotone' | undefined;
  /** `sharp` gives the icons square ends and pointed corners. */
  iconCorners?: 'round' | 'sharp' | undefined;
  /** The line width of the icons, on their grid of 16 (1.3). */
  iconStroke?: number | undefined;
};

/** One theme for each mode: the catalog UI shows the one of the user's choice, else of the OS. */
export type ThemePair = { light: ThemeVars; dark: ThemeVars };

const FONT_BASE =
  "'Soroe Sans', -apple-system, blinkmacsystemfont, 'Segoe UI', roboto, 'Hiragino Sans', 'Noto Sans JP', 'Noto Sans CJK JP', 'BIZ UDPGothic', meiryo, system-ui, sans-serif";
const FONT_CODE =
  "'Soroe Mono', ui-monospace, 'SFMono-Regular', menlo, consolas, 'BIZ UDGothic', monospace";

const light: ThemeVars = {
  base: 'light',
  colorPrimary: '#5050c0',
  colorSecondary: '#5050c0',
  appBg: '#e2e7ee',
  appContentBg: '#ffffff',
  appHoverBg: '#d5dbe4',
  appPreviewBg: '#edf0f5',
  appBorderColor: '#c5ccd7',
  appBorderRadius: 6,
  fontBase: FONT_BASE,
  fontCode: FONT_CODE,
  textColor: '#1d2330',
  textInverseColor: '#ffffff',
  textMutedColor: '#3c434e',
  barTextColor: '#3c434e',
  barHoverColor: '#1d2330',
  barSelectedColor: '#5050c0',
  barBg: '#edf0f5',
  buttonBg: '#ffffff',
  buttonBorder: '#c5ccd7',
  booleanBg: '#737a85',
  booleanSelectedBg: '#5050c0',
  inputBg: '#ffffff',
  inputBorder: '#737a85',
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
  appPreviewBg: '#edf0f5',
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

/**
 * A complete theme: the base palette with your overrides. `base` is required, as in Storybook.
 * The gray behind stories goes with the base's own grounds: with others, white unless `appPreviewBg` says.
 */
export function create(
  vars: Partial<ThemeVars> & { base: 'light' | 'dark' },
  rest: Partial<ThemeVars> = {},
): ThemeVars {
  const own = { ...rest, ...vars };
  const hasGrounds = own.appBg !== undefined || own.appContentBg !== undefined;
  return { ...themes[vars.base], ...(hasGrounds ? { appPreviewBg: '#ffffff' } : {}), ...own };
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
  'iconStroke',
  ...SIZE_KEYS,
]);
/** The keys that take one of a few words. */
const WORD_KEYS = new Map<string, readonly unknown[]>([
  ['iconStyle', ['line', 'solid', 'duotone']],
  ['iconCorners', ['round', 'sharp']],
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
        (NUMBER_KEYS.has(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) ||
        WORD_KEYS.get(k)?.includes(v) === true,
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

/** Whether a light theme leaves the grounds of the UI as they are in the base theme. */
const hasBaseGrounds = (t: ThemeVars): boolean =>
  t.base === 'light' && t.appBg === light.appBg && t.appContentBg === light.appContentBg;

const px = (n: number): string => `${n}px`;

/** CSS custom properties of the manager UI for a theme. */
export function themeToCssVars(t: ThemeVars): Record<string, string> {
  return {
    '--soroe-bg': t.appBg,
    '--soroe-surface': t.appContentBg,
    // `appContentBg`, as in Storybook; only where the grounds are the base theme's own, its gray
    '--soroe-panel-bg': hasBaseGrounds(t) ? t.appBg : t.appContentBg,
    '--soroe-story-bg': hasBaseGrounds(t) ? t.appPreviewBg : t.appContentBg,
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
