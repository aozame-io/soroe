import {
  decorated,
  defaultRender,
  extractArgTypes,
  sourceSnippet,
  vueRenderer,
} from '../../../renderers/vue';
/** The renderer for projects with Nuxt installed: each story runs in a Nuxt app (./nuxtApp.ts). */
import type { RendererModule } from '../../../types';
import { withFramework } from '../../shared';
import { suspended } from '../suspended';
import { setupNuxtApp } from './nuxtApp';

const base = withFramework({
  ...vueRenderer((app, el, context) => setupNuxtApp(app, el, context.parameters)),
  decorated,
  defaultRender,
  sourceSnippet,
  extractArgTypes,
});

export const render: RendererModule['render'] = (storyFn, el, context) =>
  base.render(() => suspended(storyFn()), el, context);

export {
  decorated,
  defaultRender,
  extractArgTypes,
  remountOnUpdate,
  sourceSnippet,
} from '../../../renderers/vue';
export const { unmount } = base;
