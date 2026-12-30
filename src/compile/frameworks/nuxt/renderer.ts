/**
 * The Vue renderer plus what Nuxt components expect: the mocked composables read
 * `parameters.nuxt` of the story being rendered, and the story is wrapped in `<Suspense>`
 * so components with a top-level `await useFetch(...)` render once their data is there.
 */
import type { RendererModule } from '../../../shared/types';
import { render as vueRender, unmount as vueUnmount } from '../../../story/renderers/vue';
import { withFramework } from '../shared';
import { suspended } from './suspended';

// Everything the Vue renderer has, with its own `render` (tests/renderers/rendererContract.test.ts)
export {
  decorated,
  defaultRender,
  extractArgTypes,
  remountOnUpdate,
  sourceSnippet,
  unmount,
} from '../../../story/renderers/vue';

const base = withFramework({ render: vueRender, unmount: vueUnmount });

export const render: RendererModule['render'] = async (storyFn, el, context) => {
  await base.render(() => suspended(storyFn()), el, context);
};
