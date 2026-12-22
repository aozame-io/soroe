import { useDarkMode } from '@soroe/soroe/addons/dark-mode';

/** The theme of a story: that of the UI, unless a link or a test says `globals=theme:Dark`. */
export function themeOf(globals: Record<string, unknown>): 'light' | 'dark' {
  // oxlint-disable-next-line react-hooks/rules-of-hooks -- a hook of the catalog's decorators, not of a component
  const dark = useDarkMode();
  const { theme } = globals;
  return theme === 'Dark' || (dark && theme !== 'Light') ? 'dark' : 'light';
}
