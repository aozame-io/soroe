/** Astro components plus Vue islands. */
import { h } from 'vue';

import {
  defaultRender as vueDefaultRender,
  render as vueRender,
  sourceSnippet as vueSourceSnippet,
  unmount as vueUnmount,
} from '../../../../story/renderers/vue';
import { withAstro } from '../renderer';

export const { render, unmount, defaultRender, sourceSnippet } = withAstro(
  {
    render: vueRender,
    unmount: vueUnmount,
    defaultRender: vueDefaultRender,
    sourceSnippet: vueSourceSnippet,
  },
  (tag, props) => h(tag, props),
);
