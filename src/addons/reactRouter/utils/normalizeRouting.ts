// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import type { ReactRouterAddonStoryParameters } from '../components/ReactRouterDecorator';
import type { RouterRoute } from '../types';

export function normalizeRouting(
  routing: ReactRouterAddonStoryParameters['routing'],
): [RouterRoute, ...RouterRoute[]] {
  if (routing === undefined) return [{ path: '/' }];
  if (typeof routing === 'string') return [{ path: routing }];

  const routes: [RouterRoute, ...RouterRoute[]] = Array.isArray(routing) ? routing : [routing];
  if (routes.length === 1) routes[0].path ??= '/';
  return routes;
}
