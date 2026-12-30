/** Astro components only (no framework islands), plus anything the vanilla renderer mounts. */
import {
  defaultRender as vanillaDefaultRender,
  render as vanillaRender,
  sourceSnippet as vanillaSourceSnippet,
  unmount as vanillaUnmount,
} from '../../../../story/renderers/vanilla';
import { withAstro } from '../renderer';

export const { render, unmount, defaultRender, sourceSnippet } = withAstro(
  {
    render: vanillaRender,
    unmount: vanillaUnmount,
    defaultRender: vanillaDefaultRender,
    sourceSnippet: vanillaSourceSnippet,
  },
  (tag, props) => Object.assign(document.createElement(tag), props),
);
