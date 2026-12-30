/** @jsxRuntime automatic */
/** @jsxImportSource react */
// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/ui/addons/reactRouter/LICENSE). Changed for soroe: stricter types,
// and soroe's preview API instead of Storybook's.
import { useMemo, type ReactNode } from 'react';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';

import { useRouteObjectsDecorator } from '../hooks/useRouteObjectsDecorator';
import { useStory } from '../hooks/useStory';
import { injectStory } from '../utils/injectStory';
import { normalizeHistory } from '../utils/normalizeHistory';
import { normalizeRouting } from '../utils/normalizeRouting';
import { RouterLogger } from './RouterLogger';

let routerInstanceCount = 0;

export function StoryRouter(): ReactNode {
  const { addonParameters } = useStory();
  const { hydrationData, routing, navigationHistory, location, future, fallback } = addonParameters;

  const decorateRouteObjects = useRouteObjectsDecorator();

  const { memoryRouter, routerKey } = useMemo(() => {
    const normalizedRoutes = normalizeRouting(routing);
    const decoratedRoutes = decorateRouteObjects(normalizedRoutes);
    const injectedRoutes = injectStory(decoratedRoutes, <RouterLogger />);

    // React Router v8 always uses partial hydration and renders the route-level
    // `HydrateFallback` during the initial data load — the `future` and
    // `fallbackElement` props on `RouterProvider` were removed. Attach the
    // configured fallback to the root route(s) so it keeps working on v7 and v8.
    // A route bringing its own fallback keeps it: react-router warns when both
    // `HydrateFallback` and `hydrateFallbackElement` are set on the same route.
    const fallbackElement = fallback ?? <Fallback />;
    const routesWithFallback = injectedRoutes.map((route) =>
      isSet(route.hydrateFallbackElement) || isSet(route.HydrateFallback)
        ? route
        : { ...route, hydrateFallbackElement: fallbackElement },
    );

    const { initialEntries, initialIndex } = normalizeHistory({
      navigationHistory,
      location,
      routes: injectedRoutes,
    });

    const resolvedOptions: NonNullable<Parameters<typeof createMemoryRouter>[1]> = {
      initialEntries,
      initialIndex,
    };
    if (hydrationData !== undefined) resolvedOptions.hydrationData = hydrationData;
    if (future !== undefined) resolvedOptions.future = future;

    // oxlint-disable-next-line react/globals -- a key per router, as the original addon does
    routerInstanceCount += 1;

    return {
      // `RouterRoute` is `RouteObject` with the addon's `useStoryElement` flag, which React Router ignores.
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion
      memoryRouter: createMemoryRouter(routesWithFallback as RouteObject[], resolvedOptions),
      routerKey: routerInstanceCount,
    };
  }, [decorateRouteObjects, hydrationData, location, navigationHistory, routing, future, fallback]);

  // `RouterProvider` seeds its state from `router.state` on mount only : handing it another router
  // keeps the state of the previous one, so a story selected after a failing one would still render
  // the error of that failing one. Keying the provider by router instance remounts it whenever the
  // router changes.
  return <RouterProvider key={routerKey} router={memoryRouter} />;
}

function isSet(value: unknown): boolean {
  return value !== undefined && value !== null;
}

function Fallback(): ReactNode {
  return <p>Performing initial data load</p>;
}
