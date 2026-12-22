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
};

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
  appHoverBg: '#24282e',
  appPreviewBg: '#ffffff',
  appBorderColor: '#30353d',
  appBorderRadius: 6,
  fontBase: FONT_BASE,
  fontCode: FONT_CODE,
  textColor: '#e6e8eb',
  textInverseColor: '#0f1012',
  textMutedColor: '#aeb3bb',
  barTextColor: '#aeb3bb',
  barHoverColor: '#e6e8eb',
  barSelectedColor: '#8f8ff0',
  barBg: '#1c1f24',
  buttonBg: '#1c1f24',
  buttonBorder: '#30353d',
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

const NUMBER_KEYS = new Set(['appBorderRadius', 'inputBorderRadius', 'gridCellSize']);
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
        (NUMBER_KEYS.has(k) && typeof v === 'number'),
    ),
  );
  return create({ ...picked, base: value['base'] });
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
