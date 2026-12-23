/** The theme of this catalog: the UI (./manager.ts) and the docs pages (./preview.tsx) use the same one. */
import { create } from '@soroe/soroe/theming';

export const theme = create({
  base: 'light',
  brandTitle: '部品目録',
  brandImage: './logo.svg',
  fontBase:
    "'Hiragino Mincho ProN', 'Yu Mincho', 'Noto Serif JP', 'Noto Serif CJK JP', 'BIZ UDPMincho', serif",
  colorPrimary: '#b7282e',
  colorSecondary: '#b7282e',
  appBg: '#efe9dc',
  appContentBg: '#f7f3ea',
  appHoverBg: '#e4dccb',
  appPreviewBg: '#fbf9f4',
  appBorderColor: '#c9bfa8',
  appBorderRadius: 2,
  textColor: '#22201c',
  textInverseColor: '#fbf9f4',
  textMutedColor: '#555045',
  barBg: '#f7f3ea',
  barTextColor: '#555045',
  barHoverColor: '#22201c',
  barSelectedColor: '#b7282e',
  buttonBg: '#fbf9f4',
  buttonBorder: '#c9bfa8',
  booleanBg: '#7a7364',
  booleanSelectedBg: '#b7282e',
  inputBg: '#fbf9f4',
  inputBorder: '#7a7364',
  inputTextColor: '#22201c',
  inputBorderRadius: 2,
});
