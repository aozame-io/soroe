// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import type { NonIndexRouteDefinition, RouteDefinition, RouterRoute } from '../../types';
import { castRouterRoute } from '../castRouterRoute';
import { hasOwnProperty, invariant } from '../misc';
import { optionalStoryArg, type StoryRouteDefinition } from '../optionalStoryArg';

/**
 * Render the story with multiple outlets nested one into the previous.
 * Use this function when your story component renders an outlet that itself can have outlet and so forth.
 * Outlets are nested in a visual/JSX order : the first element of the array will be the root, the last will be
 * the direct parent of the story
 * @see withOutlet
 * @see withOutlets
 */
export function reactRouterNestedOutlets(
  outlets: [...RouteDefinition[], NonIndexRouteDefinition],
): [RouterRoute];
export function reactRouterNestedOutlets(
  story: StoryRouteDefinition,
  outlets: [...RouteDefinition[], NonIndexRouteDefinition],
): [RouterRoute];
export function reactRouterNestedOutlets(
  ...args: [RouteDefinition[]] | [StoryRouteDefinition, RouteDefinition[]]
): [RouterRoute] {
  const [story, outlets] = optionalStoryArg(args);

  invariant(
    !hasOwnProperty(story, 'element'),
    'The story definition cannot contain the `element` property because the story element will be used',
  );

  const outletsRoot: RouterRoute = {};
  let lastOutlet = outletsRoot;

  for (const outlet of outlets) {
    const outletDefinitionObjet = castRouterRoute(outlet);
    outletDefinitionObjet.path ??= '';
    lastOutlet.children = [outletDefinitionObjet];
    lastOutlet = outletDefinitionObjet;
  }

  return [
    {
      ...story,
      useStoryElement: true,
      children: [outletsRoot],
    },
  ];
}
