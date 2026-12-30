/** RTL addon (preview): puts `globals.addonRtl` on the story's root element as `dir`. */
import { definePreviewAddon } from '../../../story/run/addon';
import { directionOf, RTL_GLOBAL } from './shared';

export default definePreviewAddon({
  initialGlobals: { [RTL_GLOBAL]: 'ltr' },
  decorators: [
    (Story, context) => {
      context.canvasElement.dir = directionOf(context.globals);
      const story: unknown = Story();
      return story;
    },
  ],
});
