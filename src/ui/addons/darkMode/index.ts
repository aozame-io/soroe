/**
 * `@soroe/soroe/addons/dark-mode`: what stories import from `storybook-dark-mode`. `useDarkMode()`
 * is a preview hook (for decorators and render functions); inside React components use the one
 * from `@soroe/soroe/addons/dark-mode/react`.
 */
import { emit } from '../../../story/run/hub';
import { useChannel, useState, useStoryContext } from '../../../story/run/previewHooks';
import { darkenCanvas } from './canvas';
import { canvasMode, DARK_MODE_EVENT_NAME, FOLLOWS_EVENT } from './shared';

export { DARK_MODE_EVENT_NAME, UPDATE_DARK_MODE_EVENT_NAME } from './shared';
export type { DarkModeParameters } from './shared';

// When loaded, not when used: an MDX page without stories calls no hook. Kept until the canvas connects
emit(FOLLOWS_EVENT);

/** Whether the stories are to be dark: the catalog's mode, or the one picked for the components. Re-renders the story when it changes. */
export function useDarkMode(): boolean {
  const [isDark, setIsDark] = useState(() => canvasMode() === 'dark');
  useChannel({
    [DARK_MODE_EVENT_NAME]: (dark: boolean) => {
      setIsDark(dark);
    },
  });
  darkenCanvas(useStoryContext(), isDark);
  return isDark;
}
