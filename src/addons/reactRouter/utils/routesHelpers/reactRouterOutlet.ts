// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import type { RouteDefinition, RouterRoute } from '../../types';
import { castRouterRoute } from '../castRouterRoute';
import { hasOwnProperty, invariant } from '../misc';
import { optionalStoryArg, type StoryRouteDefinition } from '../optionalStoryArg';

/**
 * Render the story with a single outlet
 * @see withOutlets
 * @see withNestedOutlets
 */
export function reactRouterOutlet(outlet: RouteDefinition): [RouterRoute];
export function reactRouterOutlet(
  story: StoryRouteDefinition,
  outlet: RouteDefinition,
): [RouterRoute];
export function reactRouterOutlet(
  ...args: [RouteDefinition] | [StoryRouteDefinition, RouteDefinition]
): [RouterRoute] {
  const [story, outlet] = optionalStoryArg(args);

  invariant(
    !hasOwnProperty(story, 'element'),
    'The story definition cannot contain the `element` property because the story element will be used',
  );

  const outletDefinitionObject = castRouterRoute(outlet);
  outletDefinitionObject.index = true;

  return [
    {
      ...story,
      useStoryElement: true,
      children: [outletDefinitionObject],
    },
  ];
}
