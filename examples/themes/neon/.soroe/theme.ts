/** The theme of this catalog: the UI (./manager.ts) and the docs pages (./preview.tsx) use the same one. */
import { create } from '@soroe/soroe/theming';

export const theme = create({
  base: 'dark',
  brandTitle: 'Neon Arcade Supply',
  brandImage: './logo.svg',
  fontBase: "'Outfit Variable', system-ui, sans-serif",
  colorPrimary: '#ff4fd8',
  colorSecondary: '#ff4fd8',
  appBg: '#120b24',
  appContentBg: '#1a1033',
  appHoverBg: '#2a1a52',
  appPreviewBg: '#1a1033',
  appBorderColor: '#4b2e8f',
  appBorderRadius: 10,
  textColor: '#f2eaff',
  textInverseColor: '#14091f',
  textMutedColor: '#b9a6e8',
  barBg: '#150d2b',
  barTextColor: '#b9a6e8',
  barHoverColor: '#ffffff',
  barSelectedColor: '#3ee8ff',
  buttonBg: '#24164a',
  buttonBorder: '#5b3bb0',
  booleanBg: '#8468dc',
  booleanSelectedBg: '#3ee8ff',
  inputBg: '#0e0820',
  inputBorder: '#7a5bd6',
  inputTextColor: '#f2eaff',
  inputBorderRadius: 8,
  // Icons: lightly filled behind their lines, like the glow of a tube
  iconStyle: 'duotone',
});
