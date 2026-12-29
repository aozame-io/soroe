/**
 * Soroe's look for Najimu's components (`@najimu/ui`), as the `tokens` of `UiProvider`: the colors of
 * Soroe's own screens, light and dark, and its corners, control heights and text sizes. The colors
 * come from the published theme, which a test holds against scripts/vendor/palette.css.
 */
import type { Tokens } from '@najimu/ui/react';
import { themes, type ThemeVars } from '@soroe/soroe/theming';

const { light, dark } = themes;
const of = (key: keyof ThemeVars) => ({ light: String(light[key]), dark: String(dark[key]) });

/** The Theme menu: the accent of each brand. The first one is Soroe's purple. */
const ACCENTS = {
  Indigo: of('colorSecondary'),
  Forest: { light: '#1a6b43', dark: '#8fd9b0' },
  Sunset: { light: '#a93b0c', dark: '#ffb38f' },
};

/** The look without a menu of brands: Soroe's purple. */
export const soroeTokens: Tokens & { font: string } = {
  accent: ACCENTS.Indigo,
  // The gray behind stories, so that a page and a single component stand on the same ground
  bg: { light: light.appPreviewBg, dark: dark.appBg },
  surface: of('appContentBg'),
  surfaceHover: of('appHoverBg'),
  border: of('appBorderColor'),
  text: of('textColor'),
  textMuted: of('textMutedColor'),
  inputBorder: of('inputBorder'),
  // Not in the published theme: tests/repo/showcase.test.ts compares them with palette.css
  success: { light: '#064e2d', dark: '#7fd4a0' },
  warning: { light: '#5d3d00', dark: '#f2b26b' },
  danger: { light: '#821932', dark: '#ff93a9' },
  // Soroe Sans under the name it has in Najimu, whose fonts.css the page needs. Japanese in the typeface
  // that the website brings along
  font: light.fontBase.replace("'Soroe Sans',", "'Najimu Sans', 'Noto Sans JP Variable',"),
  radius: 4,
  controlHeight: 32,
  fontSize: 16,
  headingSize: 22,
};

/** Chinese in a typeface for Chinese: the Japanese one has only a part of its characters, in other shapes. */
const chineseFont = soroeTokens.font.replace(
  "'Noto Sans JP Variable',",
  "'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', 'Noto Sans CJK SC',",
);

/** The tokens by the name in the Theme menu: one object each, so that a story drawn again gets the same. */
const byTheme = (tokens: Tokens) => ({
  other: tokens,
  named: new Map<unknown, Tokens>(
    Object.entries(ACCENTS).map(([name, accent]) => [name, { ...tokens, accent }]),
  ),
});
const TOKENS = byTheme(soroeTokens);
const CHINESE = byTheme({ ...soroeTokens, font: chineseFont });

export function tokensOf(theme: unknown, locale?: unknown): Tokens {
  const { named, other } = locale === 'zh-CN' ? CHINESE : TOKENS;
  return named.get(theme) ?? other;
}
