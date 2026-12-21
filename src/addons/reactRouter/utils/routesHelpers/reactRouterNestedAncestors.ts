// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import type { NonIndexRouteDefinition, RouteDefinitionObject, RouterRoute } from '../../types';
import { castRouterRoute } from '../castRouterRoute';
import { castArray, hasOwnProperty, invariant } from '../misc';

/**
 * Render the story as the outlet of an ancestor.
 * You can specify multiple ancestors to create a deep nesting.
 * Outlets are nested in a visual/JSX order : the first element of the array will be the root, the last will be
 * the direct parent of the story
 */
export function reactRouterNestedAncestors(
  ancestors: NonIndexRouteDefinition | NonIndexRouteDefinition[],
): [RouterRoute];
export function reactRouterNestedAncestors(
  story: Omit<RouteDefinitionObject, 'element'>,
  ancestors: NonIndexRouteDefinition | NonIndexRouteDefinition[],
): [RouterRoute];
export function reactRouterNestedAncestors(
  ...args:
    | [NonIndexRouteDefinition | NonIndexRouteDefinition[]]
    | [Omit<RouteDefinitionObject, 'element'>, NonIndexRouteDefinition | NonIndexRouteDefinition[]]
): [RouterRoute] {
  const story: Omit<RouteDefinitionObject, 'element'> = args.length === 1 ? {} : args[0];
  const ancestors = castArray(args.length === 1 ? args[0] : args[1]);

  invariant(
    !hasOwnProperty(story, 'element'),
    'The story definition cannot contain the `element` property because the story element will be used',
  );

  const ancestorsRoot: RouterRoute = { path: '/' };
  let lastAncestor = ancestorsRoot;

  for (const ancestor of ancestors) {
    const ancestorDefinitionObjet = castRouterRoute(ancestor);
    ancestorDefinitionObjet.path ??= '';
    lastAncestor.children = [ancestorDefinitionObjet];
    lastAncestor = ancestorDefinitionObjet;
  }

  lastAncestor.children = [
    {
      ...story,
      index: true,
      useStoryElement: true,
    },
  ];

  return [ancestorsRoot];
}
