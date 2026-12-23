import type { PreviewApi } from '../../previewApi';
/** Color picker (preview): finds the CSS variables of a color, and picks from elements. */
import { definePreviewAddon } from '../../story/addon';
import type { Rgba } from '../devtools/contrast';
import { LOOKUP, PICKED, POINT, VARIABLES } from './shared';

/** The story rather than the page: a decorator often sets the theme on an element around it. */
const storyElement = (): Element =>
  document.querySelector('#storybook-root:not([hidden]) > *') ?? document.body;

export default definePreviewAddon({
  setup(api: PreviewApi) {
    let wanted = false;
    let stop: (() => void) | undefined;
    const answer = async (color: Rgba, el: Element): Promise<void> => {
      const { variablesWith } = await import('./tokens');
      api.emit(VARIABLES, color, variablesWith(color, el));
    };
    const point = async (): Promise<void> => {
      const { pointAtColor } = await import('./pointer');
      if (!wanted || stop !== undefined) return; // called off, or asked twice, while loading
      stop = pointAtColor((picked, el) => {
        stop = undefined;
        wanted = false;
        api.emit(PICKED, picked);
        if (picked !== undefined && el !== undefined) void answer(picked.color, el);
      });
    };
    api.on(LOOKUP, (color: never) => void answer(color, storyElement()));
    api.on(POINT, (on: never) => {
      wanted = Boolean(on);
      stop?.();
      stop = undefined;
      if (!wanted) return;
      void point();
    });
  },
});
