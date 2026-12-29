/**
 * The React renderer plus what Next.js components expect from the page:
 * - the mocked `next/*` modules read `parameters.nextjs` of the story being rendered;
 * - async (server) components can be the story's `component` (or nested anywhere in the
 *   project's JSX, see ./asyncComponents.ts).
 */
import {
  defaultRender as reactDefaultRender,
  render as reactRender,
  unmount as reactUnmount,
} from '../../renderers/react';
import type { Args, RenderResult } from '../../types';
import { withFramework } from '../shared';
import { asyncElement, isAsyncComponent } from './asyncComponents';

// Everything the React renderer has, with its own `render` and `defaultRender`
// (tests/renderers/rendererContract.test.ts)
export {
  configure,
  extractArgTypes,
  fastRefresh,
  jsx,
  written,
  sourceSnippet,
  unmount,
} from '../../renderers/react';

export const { render } = withFramework({ render: reactRender, unmount: reactUnmount });

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (isAsyncComponent(component)) return asyncElement(component, args);
  return reactDefaultRender(component, args);
}
