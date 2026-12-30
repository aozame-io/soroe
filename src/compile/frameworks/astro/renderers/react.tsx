/** Astro components plus React islands. */
import { createElement } from 'react';

import {
  defaultRender as reactDefaultRender,
  render as reactRender,
  sourceSnippet as reactSourceSnippet,
  unmount as reactUnmount,
} from '../../../../story/renderers/react';
import { withAstro } from '../renderer';

export { configure } from '../../../../story/renderers/react';

export const { render, unmount, defaultRender, sourceSnippet } = withAstro(
  {
    render: reactRender,
    unmount: reactUnmount,
    defaultRender: reactDefaultRender,
    sourceSnippet: reactSourceSnippet,
  },
  (tag, props) => createElement(tag, props),
);
