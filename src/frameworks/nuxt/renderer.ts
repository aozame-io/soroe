/**
 * The Vue renderer plus what Nuxt components expect: the mocked composables read
 * `parameters.nuxt` of the story being rendered, and the story is wrapped in `<Suspense>`
 * so components with a top-level `await useFetch(...)` render once their data is there.
 */
import {
  defaultRender as vueDefaultRender,
  extractArgTypes as vueExtractArgTypes,
  render as vueRender,
  sourceSnippet as vueSourceSnippet,
  unmount as vueUnmount,
} from '../../renderers/vue';
import type { RendererModule } from '../../types';
import { withFramework } from '../shared';
import { suspended } from './suspended';

export { remountOnUpdate } from '../../renderers/vue';

const base = withFramework({
  render: vueRender,
  unmount: vueUnmount,
  defaultRender: vueDefaultRender,
  sourceSnippet: vueSourceSnippet,
  extractArgTypes: vueExtractArgTypes,
});

export const render: RendererModule['render'] = async (storyFn, el, context) => {
  await base.render(() => suspended(storyFn()), el, context);
};

export const { unmount, defaultRender, sourceSnippet, extractArgTypes } = base;
