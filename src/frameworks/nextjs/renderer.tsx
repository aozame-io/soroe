/**
 * The React renderer plus what Next.js components expect from the page:
 * - the mocked `next/*` modules read `parameters.nextjs` of the story being rendered;
 * - async (server) components can be the story's `component` (or nested anywhere in the
 *   project's JSX, see ./asyncComponents.ts).
 */
import {
  defaultRender as reactDefaultRender,
  render as reactRender,
  sourceSnippet as reactSourceSnippet,
  unmount as reactUnmount,
} from '../../renderers/react';
import type { Args, RenderResult } from '../../types';
import { withFramework } from '../shared';
import { asyncElement, isAsyncComponent } from './asyncComponents';

export { configure, fastRefresh } from '../../renderers/react';

export const { render, unmount, sourceSnippet } = withFramework({
  render: reactRender,
  unmount: reactUnmount,
  sourceSnippet: reactSourceSnippet,
});

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (isAsyncComponent(component)) return asyncElement(component, args);
  return reactDefaultRender(component, args);
}
