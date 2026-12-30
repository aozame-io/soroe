/** @jsxRuntime automatic */
/** @jsxImportSource react */
// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/ui/addons/reactRouter/LICENSE). Changed for soroe: stricter types,
// and soroe's preview API instead of Storybook's.
import type { ReactNode } from 'react';

import { isRecord } from '../../../shared/guards';
import type { Decorator, RenderResult, StoryContext } from '../../../shared/types';
import { ReactRouterDecorator } from './components/ReactRouterDecorator';
import { PARAM_KEY } from './constants';

const decorate = (Story: () => unknown, context: StoryContext): RenderResult => {
  // The parameters are handed over untouched: normalizing them here would produce a brand new
  // object on every render, hence a brand new router on every render.
  const parameters: unknown = context.parameters[PARAM_KEY];
  // `disable` skips the decorator, as with every decorator made by Storybook's `makeDecorator`.
  if (isRecord(parameters) && parameters['disable'] === true) return Story();
  return (
    <ReactRouterDecorator
      // The React renderer's stories render to React nodes.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      renderStory={() => Story() as ReactNode}
      rawAddonParameters={isRecord(parameters) ? parameters : undefined}
    />
  );
};

/**
 * Renders the story inside a React Router memory router built from `parameters.reactRouter`, as
 * `withRouter` of `storybook-addon-remix-react-router`. Use it as `decorators: [withRouter]` (or
 * `withRouter()`). `parameters.reactRouter.disable` skips it.
 */
export function withRouter(): Decorator;
export function withRouter(...args: Parameters<Decorator>): RenderResult;
export function withRouter(...args: [] | Parameters<Decorator>): RenderResult {
  return args.length === 0 ? decorate : decorate(...args);
}
