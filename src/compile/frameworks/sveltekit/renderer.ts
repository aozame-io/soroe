/** The Svelte renderer; rendering ends the time in which a docs page's story may set the `$app/*` mocks. */
import { render as svelteRender, unmount as svelteUnmount } from '../../../story/renderers/svelte';
import { withFramework } from '../shared';
import { endDocsSetup } from './mocks/docsIsolation';
import { pageDefaultsChanged } from './mocks/state.svelte';

// Everything the Svelte renderer has, with its own `render` (tests/renderers/rendererContract.test.ts)
export {
  decorated,
  defaultRender,
  extractArgTypes,
  remountOnUpdate,
  sourceSnippet,
  unmount,
} from '../../../story/renderers/svelte';

export const { render } = withFramework({
  render: (storyFn, el, context) => {
    if (context.viewMode === 'docs') endDocsSetup(context.canvasElement, pageDefaultsChanged());
    return svelteRender(storyFn, el, context);
  },
  unmount: svelteUnmount,
});
