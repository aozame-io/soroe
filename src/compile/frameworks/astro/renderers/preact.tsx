/** Astro components plus Preact islands. */
import { createElement } from 'preact';

import {
  defaultRender as preactDefaultRender,
  render as preactRender,
  sourceSnippet as preactSourceSnippet,
  unmount as preactUnmount,
} from '../../../../story/renderers/preact';
import { withAstro } from '../renderer';

export const { render, unmount, defaultRender, sourceSnippet } = withAstro(
  {
    render: preactRender,
    unmount: preactUnmount,
    defaultRender: preactDefaultRender,
    sourceSnippet: preactSourceSnippet,
  },
  (tag, props) => createElement(tag, props),
);
