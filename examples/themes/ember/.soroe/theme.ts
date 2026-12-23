/** The theme of this catalog: the UI (./manager.ts) and the docs pages (./preview.tsx) use the same one. */
import { create } from '@soroe/soroe/theming';

export const theme = create({
  base: 'dark',
  brandTitle: 'Ember Kitchen',
  brandImage: './logo.svg',
  fontBase: "'Space Grotesk Variable', system-ui, sans-serif",
  colorPrimary: '#ff8a4c',
  colorSecondary: '#ff8a4c',
  appBg: '#1c1210',
  appContentBg: '#261815',
  appHoverBg: '#3a231d',
  appPreviewBg: '#261815',
  appBorderColor: '#5a372c',
  appBorderRadius: 12,
  textColor: '#fdeee6',
  textInverseColor: '#1c1210',
  textMutedColor: '#d9b3a3',
  barBg: '#1c1210',
  barTextColor: '#d9b3a3',
  barHoverColor: '#fdeee6',
  barSelectedColor: '#ffb347',
  buttonBg: '#30201b',
  buttonBorder: '#5a372c',
  booleanBg: '#9a6b59',
  booleanSelectedBg: '#ff8a4c',
  inputBg: '#1c1210',
  inputBorder: '#9a6b59',
  inputTextColor: '#fdeee6',
  inputBorderRadius: 10,
  // Icons: filled, as warm and heavy as the rest
  iconStyle: 'solid',
});
