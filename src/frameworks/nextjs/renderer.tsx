/**
 * The React renderer plus what Next.js components expect from the page:
 * - the mocked `next/*` modules read `parameters.nextjs` of the story being rendered;
 * - async (server) components can be the story's `component`: the renderer awaits them
 *   and renders their result (async components nested deeper still need Next.js).
 */
import { createElement } from 'react';

import {
  defaultRender as reactDefaultRender,
  render as reactRender,
  sourceSnippet as reactSourceSnippet,
  unmount as reactUnmount,
} from '../../renderers/react';
import type { Args, RenderResult } from '../../types';
import { withFramework } from '../shared';
import { ServerComponent, type AsyncComponent } from './ServerComponent';

function isAsyncComponent(v: unknown): v is AsyncComponent {
  return typeof v === 'function' && v.constructor.name === 'AsyncFunction';
}

export { fastRefresh } from '../../renderers/react';

export const { render, unmount, sourceSnippet } = withFramework({
  render: reactRender,
  unmount: reactUnmount,
  sourceSnippet: reactSourceSnippet,
});

export function defaultRender(component: unknown, args: Args): RenderResult {
  if (isAsyncComponent(component))
    return createElement(ServerComponent, { component, props: args });
  return reactDefaultRender(component, args);
}
