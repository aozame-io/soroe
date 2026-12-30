// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/ui/addons/reactRouter/LICENSE). Changed for soroe: stricter types,
// and soroe's preview API instead of Storybook's.
import type { RouteDefinition, RouterRoute } from '../types';
import { isValidReactNode } from './isValidReactNode';

export function castRouterRoute(definition: RouteDefinition): RouterRoute {
  if (isValidReactNode(definition)) {
    return { element: definition };
  }

  return definition;
}
