// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import type { ReactElement } from 'react';

import type { RouterRoute } from '../types';

export function injectStory(routes: RouterRoute[], StoryElement: ReactElement): RouterRoute[] {
  // Single route, no children
  const [only] = routes;
  if (routes.length === 1 && only !== undefined && (only.children ?? []).length === 0) {
    return [{ ...only, element: StoryElement }];
  }

  const storyRouteIndex = routes.findIndex((route) => route.useStoryElement === true);

  if (storyRouteIndex !== -1) {
    return routes.map((route) => {
      if (route.useStoryElement !== true) return route;

      return {
        ...route,
        element: StoryElement,
      };
    });
  }

  return routes.map((route) => {
    if (!route.children) return route;

    return {
      ...route,
      children: injectStory(route.children, StoryElement),
    };
  });
}
