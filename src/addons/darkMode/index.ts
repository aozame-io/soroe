/**
 * `@soroe/soroe/addons/dark-mode`: what stories import from `storybook-dark-mode`. `useDarkMode()`
 * is a preview hook (for decorators and render functions); inside React components use the one
 * from `@soroe/soroe/addons/dark-mode/react`.
 */
import { useChannel, useState } from '../../previewHooks';
import { DARK_MODE_EVENT_NAME, readStore } from './shared';

export { DARK_MODE_EVENT_NAME, UPDATE_DARK_MODE_EVENT_NAME } from './shared';
export type { DarkModeParameters } from './shared';

/** Whether the catalog is in dark mode. Re-renders the story when it changes. */
export function useDarkMode(): boolean {
  const [isDark, setIsDark] = useState(() => readStore().current === 'dark');
  useChannel({
    [DARK_MODE_EVENT_NAME]: (dark: boolean) => {
      setIsDark(dark);
    },
  });
  return isDark;
}
