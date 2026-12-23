/** The themed catalogs, in the order they are listed. On the website they sit side by side as `theme-<id>`. */
export const THEMES = [
  { id: 'terminal', name: 'Terminal' },
  { id: 'newsprint', name: 'Newsprint' },
  { id: 'neon', name: 'Neon' },
  { id: 'blueprint', name: 'Blueprint' },
  { id: 'matcha', name: 'Matcha' },
  { id: 'contrast', name: 'High contrast' },
  { id: 'sumi', name: 'Sumi' },
  { id: 'harbor', name: 'Harbor' },
  { id: 'ember', name: 'Ember' },
  { id: 'arcade', name: 'Arcade' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];
