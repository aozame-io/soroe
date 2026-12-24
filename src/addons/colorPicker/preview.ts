import type { Rgba } from '#ui/page/contrast';

/** Color picker (preview): finds the CSS variables of a color, and picks from elements. */
import { t } from '../../client/i18n';
import type { PreviewApi } from '../../previewApi';
import { definePreviewAddon } from '../../story/addon';
import { LOOKUP, PICKED, POINT, VARIABLES } from './shared';

/** The story rather than the page: a decorator often sets the theme on an element around it. */
const storyElement = (): Element =>
  document.querySelector('#storybook-root:not([hidden]) > *') ?? document.body;

export default definePreviewAddon({
  setup(api: PreviewApi) {
    let wanted = false;
    let stop: (() => void) | undefined;
    const answer = async (color: Rgba, el: Element): Promise<void> => {
      const { variablesWith } = await import('#ui/page/tokens');
      // Those of Soroe are there for the parts of docs pages, and not of the project
      const names = variablesWith(color, el).filter((name) => !name.startsWith('--soroe-'));
      api.emit(VARIABLES, color, names);
    };
    const point = async (): Promise<void> => {
      const { pointAtColor } = await import('#ui/page/pointer');
      if (!wanted || stop !== undefined) return; // called off, or asked twice, while loading
      stop = pointAtColor((picked, el) => {
        stop = undefined;
        wanted = false;
        api.emit(PICKED, picked);
        if (picked !== undefined && el !== undefined) void answer(picked.color, el);
      }, t);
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
