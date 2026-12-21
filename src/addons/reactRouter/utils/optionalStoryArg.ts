// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import type { NonIndexRouteDefinitionObject, RouterRoute } from '../types';
import { castRouterRoute } from './castRouterRoute';

export type StoryRouteDefinition = string | Omit<NonIndexRouteDefinitionObject, 'element'>;

/** Splits the arguments of a route helper whose first argument, the story's route, is optional. */
export function optionalStoryArg<RestType>(
  args: [RestType] | [StoryRouteDefinition, RestType],
): [RouterRoute, RestType] {
  if (args.length === 1) return [{}, args[0]];
  const [story, rest] = args;
  return [typeof story === 'string' ? { path: story } : castRouterRoute(story), rest];
}
