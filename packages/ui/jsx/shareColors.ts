/**
 * The colors of Soroe's screens as they are: what draws the picture may know no CSS variables. The test keeps them
 * the same as the tokens.
 */
export const SHARE_COLORS = {
  light: { bg: '#f6f7f9', surface: '#fff', border: '#e3e6ea', text: '#1d2330', muted: '#4c525b' },
  dark: { bg: '#15171b', surface: '#1c1f24', border: '#3a3f48', text: '#e6e8eb', muted: '#bbc0c8' },
} as const;
export const SHARE_ACCENTS = { light: '#5b5bd6', dark: '#8f8ff0' } as const;
