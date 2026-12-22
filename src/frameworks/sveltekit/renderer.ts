/** The Svelte renderer; rendering ends the time in which a docs page's story may set the `$app/*` mocks. */
import {
  defaultRender as svelteDefaultRender,
  extractArgTypes as svelteExtractArgTypes,
  render as svelteRender,
  sourceSnippet as svelteSourceSnippet,
  unmount as svelteUnmount,
} from '../../renderers/svelte';
import { withFramework } from '../shared';
import { endDocsSetup } from './mocks/docsIsolation';
import { pageDefaultsChanged } from './mocks/state.svelte';

export { remountOnUpdate } from '../../renderers/svelte';

export const { render, unmount, defaultRender, sourceSnippet, extractArgTypes } = withFramework({
  render: (storyFn, el, context) => {
    if (context.viewMode === 'docs') endDocsSetup(context.canvasElement, pageDefaultsChanged());
    return svelteRender(storyFn, el, context);
  },
  unmount: svelteUnmount,
  defaultRender: svelteDefaultRender,
  sourceSnippet: svelteSourceSnippet,
  extractArgTypes: svelteExtractArgTypes,
});
