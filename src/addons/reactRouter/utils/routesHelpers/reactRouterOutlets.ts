// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import type {
  NonIndexRouteDefinitionObject,
  RouteDefinitionObject,
  RouterRoute,
} from '../../types';
import { hasOwnProperty, invariant } from '../misc';
import { optionalStoryArg } from '../optionalStoryArg';

/**
 * Render the story with multiple possible outlets.
 * Use this function when your story component can navigate and you want a different outlet depending on the path.
 * @see withOutlet
 * @see withNestedOutlets
 */
export function reactRouterOutlets(outlets: RouteDefinitionObject[]): [RouterRoute];
export function reactRouterOutlets(
  story: string | Omit<NonIndexRouteDefinitionObject, 'element'>,
  outlets: RouteDefinitionObject[],
): [RouterRoute];
export function reactRouterOutlets(
  ...args:
    | [RouteDefinitionObject[]]
    | [string | Omit<NonIndexRouteDefinitionObject, 'element'>, RouteDefinitionObject[]]
): [RouterRoute] {
  const [story, outlets] = optionalStoryArg(args);

  invariant(
    !hasOwnProperty(story, 'element'),
    'The story definition cannot contain the `element` property because the story element will be used',
  );

  return [
    {
      ...story,
      useStoryElement: true,
      children: outlets,
    },
  ];
}
