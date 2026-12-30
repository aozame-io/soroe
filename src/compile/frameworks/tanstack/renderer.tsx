/**
 * The React renderer for TanStack projects: before a story renders, its router has run the first
 * loaders (`beforeLoad`, `loader`), so the route's data is there in the first frame and in `play`.
 */
import { render as reactRender, unmount as reactUnmount } from '../../../story/renderers/react';
import { withFramework } from '../shared';
import { loadStoryRouter } from './routing/storyRouter';

// Everything the React renderer has, with its own `render` (tests/renderers/rendererContract.test.ts)
export {
  configure,
  defaultRender,
  extractArgTypes,
  fastRefresh,
  jsx,
  written,
  sourceSnippet,
  unmount,
} from '../../../story/renderers/react';

export const { render } = withFramework({
  render: async (storyFn, el, context) => {
    await loadStoryRouter(context);
    await reactRender(storyFn, el, context);
  },
  unmount: reactUnmount,
});
