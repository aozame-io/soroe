/** The theme of this catalog: the UI (./manager.ts) and the docs pages (./preview.tsx) use the same one. */
import { create } from '@soroe/soroe/theming';

export const theme = create({
  base: 'dark',
  brandTitle: 'SHOP ADMIN  1UP',
  fontBase: "'Pixelify Sans Variable', ui-monospace, 'SFMono-Regular', menlo, consolas, monospace",
  colorPrimary: '#ffd60a',
  colorSecondary: '#ffd60a',
  appBg: '#0d0f2b',
  appContentBg: '#14173d',
  appHoverBg: '#232866',
  appPreviewBg: '#14173d',
  appBorderColor: '#4a52c4',
  appBorderRadius: 0,
  textColor: '#f4f4ff',
  textInverseColor: '#0d0f2b',
  textMutedColor: '#b4b9f5',
  barBg: '#0d0f2b',
  barTextColor: '#b4b9f5',
  barHoverColor: '#ffffff',
  barSelectedColor: '#4dffb5',
  buttonBg: '#1b1f52',
  buttonBorder: '#5b63d6',
  booleanBg: '#5b63d6',
  booleanSelectedBg: '#4dffb5',
  inputBg: '#0d0f2b',
  inputBorder: '#7c84ee',
  inputTextColor: '#f4f4ff',
  inputBorderRadius: 0,
  // Sizes: a pixel typeface needs larger text, and every corner is square
  fontSize: 16,
  smallBorderRadius: 0,
  pillBorderRadius: 0,
  // Icons: square ends and pointed corners, and a line as heavy as the pixels of the typeface
  iconCorners: 'sharp',
  iconStroke: 1.6,
});
