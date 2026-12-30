/** What is behind a story that follows the mode: dark with it, unless the project colors its page itself. */
import type { StoryContext } from '../../../shared/types';

/** On a docs page the box of the story, else the page (src/ui/preview/styles.css). */
export function darkenCanvas(
  { viewMode, canvasElement }: Pick<StoryContext, 'viewMode' | 'canvasElement'>,
  dark: boolean,
): void {
  if (viewMode !== 'docs') {
    document.documentElement.toggleAttribute('data-soroe-dark', dark);
    return;
  }
  // Without the attribute, `parameters.docs.theme` colors it
  const box = canvasElement.closest<HTMLElement>('.sbdocs-preview[data-soroe-theme]');
  if (box !== null) box.dataset['soroeTheme'] = dark ? 'dark' : 'light';
}
