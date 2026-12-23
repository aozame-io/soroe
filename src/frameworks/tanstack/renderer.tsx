/**
 * The React renderer for TanStack projects: before a story renders, its router has run the first
 * loaders (`beforeLoad`, `loader`), so the route's data is there in the first frame and in `play`.
 */
import {
  defaultRender as reactDefaultRender,
  extractArgTypes as reactExtractArgTypes,
  render as reactRender,
  sourceSnippet as reactSourceSnippet,
  unmount as reactUnmount,
} from '../../renderers/react';
import { withFramework } from '../shared';
import { loadStoryRouter } from './routing/storyRouter';

export { configure, fastRefresh } from '../../renderers/react';

export const { render, unmount, defaultRender, sourceSnippet, extractArgTypes } = withFramework({
  render: async (storyFn, el, context) => {
    await loadStoryRouter(context);
    await reactRender(storyFn, el, context);
  },
  unmount: reactUnmount,
  defaultRender: reactDefaultRender,
  sourceSnippet: reactSourceSnippet,
  extractArgTypes: reactExtractArgTypes,
});
