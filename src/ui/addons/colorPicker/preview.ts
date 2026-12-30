/** Color picker (preview): finds the CSS variables of a color, and picks from elements. */
import type { Rgba } from '#ui/color';

import type { PreviewApi } from '../../../previewApi';
import { definePreviewAddon } from '../../../story/run/addon';
import { pageWords } from '../../common/pageWords';
import { LOOKUP, PICKED, POINT, VARIABLES } from './shared';

/** The story rather than the page: a decorator often sets the theme on an element around it. */
const storyElement = (): Element =>
  document.querySelector('#storybook-root:not([hidden]) > *') ?? document.body;

export default definePreviewAddon({
  setup(api: PreviewApi) {
    let wanted = false;
    let pointing: AbortController | undefined;
    const answer = async (color: Rgba, el: Element): Promise<void> => {
      const { variablesWith } = await import('#ui/variables');
      // Those of Soroe are there for the parts of docs pages, and not of the project
      const names = variablesWith(color, el).filter((name) => !name.startsWith('--soroe-'));
      api.emit(VARIABLES, color, names);
    };
    const point = async (): Promise<void> => {
      const { pointAtColor } = await import('#ui/pointAtColor');
      if (!wanted || pointing !== undefined) return; // called off, or asked twice, while loading
      const own = new AbortController();
      pointing = own;
      const picked = await pointAtColor({ words: pageWords, signal: own.signal });
      if (own.signal.aborted) return;
      pointing = undefined;
      wanted = false;
      api.emit(PICKED, picked && { color: picked.color, use: picked.use });
      if (picked?.element !== undefined) void answer(picked.color, picked.element);
    };
    api.on(LOOKUP, (color: never) => void answer(color, storyElement()));
    api.on(POINT, (on: never) => {
      wanted = Boolean(on);
      pointing?.abort();
      pointing = undefined;
      if (!wanted) return;
      void point();
    });
  },
});
