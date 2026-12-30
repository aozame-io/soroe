/** The renderer for projects with Nuxt installed: each story runs in a Nuxt app (./nuxtApp.ts). */
import type { RendererModule } from '../../../../shared/types';
import {
  decorated,
  defaultRender,
  extractArgTypes,
  sourceSnippet,
  vueRenderer,
} from '../../../../story/renderers/vue';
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
} from '../../../../story/renderers/vue';
export const { unmount } = base;
