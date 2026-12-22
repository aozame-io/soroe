/**
 * The Vue renderer plus what Nuxt components expect: the mocked composables read
 * `parameters.nuxt` of the story being rendered, and the story is wrapped in `<Suspense>`
 * so components with a top-level `await useFetch(...)` render once their data is there.
 */
import { h, isVNode, Suspense, type Component } from 'vue';

import { isRecord } from '../../guards';
import {
  defaultRender as vueDefaultRender,
  extractArgTypes as vueExtractArgTypes,
  render as vueRender,
  sourceSnippet as vueSourceSnippet,
  unmount as vueUnmount,
} from '../../renderers/vue';
import type { RendererModule, RenderResult } from '../../types';
import { withFramework } from '../shared';

export { remountOnUpdate } from '../../renderers/vue';

const isComponent = (v: unknown): v is Component => typeof v === 'function' || isRecord(v);

/** Puts what the story returned (a VNode or a component) inside `<Suspense>`. */
function suspended(result: RenderResult): RenderResult {
  if (isVNode(result)) return h(Suspense, null, { default: () => result });
  if (isComponent(result)) return h(Suspense, null, { default: () => h(result) });
  return result;
}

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
