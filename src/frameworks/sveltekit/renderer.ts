/** The Svelte renderer; the `$app/*` mocks read `parameters.sveltekit` of the story being rendered. */
import {
  defaultRender as svelteDefaultRender,
  extractArgTypes as svelteExtractArgTypes,
  render as svelteRender,
  sourceSnippet as svelteSourceSnippet,
  unmount as svelteUnmount,
} from '../../renderers/svelte';
import { withFramework } from '../shared';

export const { render, unmount, defaultRender, sourceSnippet, extractArgTypes } = withFramework({
  render: svelteRender,
  unmount: svelteUnmount,
  defaultRender: svelteDefaultRender,
  sourceSnippet: svelteSourceSnippet,
  extractArgTypes: svelteExtractArgTypes,
});
