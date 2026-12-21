// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import { useCallback } from 'react';

import type { RouterRoute } from '../types';
import { useActionDecorator } from './useActionDecorator';
import { useLoaderDecorator } from './useLoaderDecorator';

type RouteObjectDecorator = (routeDefinitions: RouterRoute[]) => RouterRoute[];

/**
 * Wraps the actions and loaders of the routes (also those a `lazy` function loads) so that the
 * React Router panel logs them. The object form of `lazy` is left as it is, as in the original addon.
 */
export function useRouteObjectsDecorator(): RouteObjectDecorator {
  const decorateAction = useActionDecorator();
  const decorateLoader = useLoaderDecorator();

  return useCallback(
    (routeDefinitions: RouterRoute[]): RouterRoute[] => {
      const decorate = (routes: RouterRoute[]): RouterRoute[] =>
        routes.map((routeDefinition) => {
          const { action, loader, children, lazy } = routeDefinition;
          const augmented = { ...routeDefinition };
          if (typeof lazy === 'function') {
            augmented.lazy = async () => {
              const lazyResult = await lazy();
              const augmentedLazyResult = { ...lazyResult };
              if (typeof lazyResult.action === 'function')
                augmentedLazyResult.action = decorateAction(lazyResult.action);
              if (typeof lazyResult.loader === 'function')
                augmentedLazyResult.loader = decorateLoader(lazyResult.loader);
              return augmentedLazyResult;
            };
          }
          if (typeof action === 'function') augmented.action = decorateAction(action);
          if (typeof loader === 'function') augmented.loader = decorateLoader(loader);
          if (children !== undefined) augmented.children = decorate(children);
          return augmented;
        });
      return decorate(routeDefinitions);
    },
    [decorateAction, decorateLoader],
  );
}
