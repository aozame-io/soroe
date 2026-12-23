/**
 * `storybook/theming` for React addons (compat mode): the theme variables and helpers of
 * `@soroe/soroe/theming`, Storybook's converted theme object (`theme.color.secondary`,
 * `theme.background.app`, …) and the styling functions (`styled`, `css`, …) without emotion.
 */
import { getConfig } from '../client/manager/registry';
import { themes, type ThemeVars, toTheme, toThemePair } from '../theming';
import { setDefaultTheme, type Theme } from './styled';

export { create, themes, type ThemeVars } from '../theming';
export {
  css,
  Global,
  jsx,
  keyframes,
  styled,
  ThemeProvider,
  useTheme,
  withTheme,
  type Interpolation,
  type SerializedStyles,
  type Theme,
} from './styled';

const palette = {
  orange: '#e8743b',
  gold: '#d9a514',
  green: '#3d9a4e',
  seafoam: '#2fa59e',
  purple: '#7a5cc9',
  ultraviolet: '#4b3fb3',
  positive: '#3d9a4e',
  negative: '#d4384e',
  warning: '#c77b00',
  critical: '#ffffff',
};

export const typography = {
  fonts: { base: themes.light.fontBase, mono: themes.light.fontCode },
  weight: { regular: 400, bold: 700 },
  size: { s1: 12, s2: 14, s3: 16, m1: 20, m2: 24, m3: 28, l1: 32, l2: 40, l3: 48, code: 90 },
};

/** Storybook's full theme object from the theme variables (`convert` in `storybook/theming`). */
export function convert(vars: ThemeVars = themes.normal): Theme {
  const dark = vars.base === 'dark';
  return {
    base: vars.base,
    color: {
      ...palette,
      primary: vars.colorPrimary,
      secondary: vars.colorSecondary,
      tertiary: vars.appHoverBg,
      ancillary: vars.colorSecondary,
      lightest: dark ? '#1c1f24' : '#ffffff',
      lighter: dark ? '#2c2f35' : '#f6f7f9',
      light: dark ? '#3a3f48' : '#eef0f3',
      mediumlight: dark ? '#3a3f47' : '#e3e6ea',
      medium: dark ? '#4b515a' : '#d5d9df',
      mediumdark: vars.textMutedColor,
      dark: dark ? '#c2c7ce' : '#454c58',
      darker: dark ? '#dde0e4' : '#2c323d',
      darkest: vars.textColor,
      border: vars.appBorderColor,
      defaultText: vars.textColor,
      inverseText: vars.textInverseColor,
      positiveText: palette.positive,
      negativeText: palette.negative,
      warningText: palette.warning,
    },
    background: {
      app: vars.appBg,
      bar: vars.barBg,
      content: vars.appContentBg,
      preview: vars.appPreviewBg,
      hoverable: vars.appHoverBg,
      gridCellSize: vars.gridCellSize ?? 10,
      positive: '#eaf6ec',
      negative: '#fdecee',
      warning: '#fff5e0',
      critical: palette.negative,
    },
    typography: {
      ...typography,
      fonts: { base: vars.fontBase, mono: vars.fontCode },
    },
    input: {
      border: vars.inputBorder,
      background: vars.inputBg,
      color: vars.inputTextColor,
      borderRadius: vars.inputBorderRadius,
    },
    layoutMargin: 10,
    appBorderColor: vars.appBorderColor,
    appBorderRadius: vars.appBorderRadius,
    textMutedColor: vars.textMutedColor,
    barTextColor: vars.barTextColor,
    barHoverColor: vars.barHoverColor,
    barSelectedColor: vars.barSelectedColor,
    barBg: vars.barBg,
    buttonBg: vars.buttonBg,
    buttonBorder: vars.buttonBorder,
    booleanBg: vars.booleanBg,
    booleanSelectedBg: vars.booleanSelectedBg,
    brand: {
      title: vars.brandTitle,
      url: vars.brandUrl,
      image: vars.brandImage,
      target: vars.brandTarget,
    },
    animation: {},
    easing: { rubber: 'cubic-bezier(0.175, 0.885, 0.335, 1.05)' },
  };
}

/** Accepts theme variables or an already converted theme. */
export function ensure(input: ThemeVars | Theme | undefined): Theme {
  if (input === undefined) return convert();
  return 'color' in input
    ? input
    : convert({ ...themes[input.base === 'dark' ? 'dark' : 'light'], ...input });
}

/** The theme of the catalog UI right now (`addons.setConfig({ theme })`, else the OS setting). */
export function managerTheme(): Theme {
  const { theme } = getConfig();
  return convert(toThemePair(theme)?.[themes.normal.base] ?? toTheme(theme) ?? themes.normal);
}

const light = convert(themes.light);
// Storybook's docs pages are light unless `parameters.docs.theme` says otherwise
setDefaultTheme(() => light);
export const { color, background } = light;
export const ignoreSsrWarning = '';
