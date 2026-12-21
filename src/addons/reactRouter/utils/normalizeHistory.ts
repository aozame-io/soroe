// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import { generatePath, type InitialEntry } from 'react-router';

import type { ReactRouterAddonStoryParameters } from '../components/ReactRouterDecorator';
import type { LocationParameters, RouterRoute } from '../types';

export type NormalizedHistoryParameters = {
  navigationHistory?: ReactRouterAddonStoryParameters['navigationHistory'] | undefined;
  location?: ReactRouterAddonStoryParameters['location'] | undefined;
  routes: RouterRoute[];
};

export function normalizeHistory({
  navigationHistory,
  location,
  routes,
}: NormalizedHistoryParameters): { initialEntries: InitialEntry[]; initialIndex: number } {
  if (navigationHistory !== undefined) {
    const initialEntries: InitialEntry[] = [];
    let initialIndex: number | undefined;
    // `Object.values` drops the holes of a sparse array.
    const compactNavigationHistory = Object.values(navigationHistory);

    for (const [i, entry] of compactNavigationHistory.entries()) {
      const { path: userPath, pathParams, searchParams, hash, state, isInitialLocation } = entry;
      if (isInitialLocation === true) initialIndex = i;

      const stringifiedPathParams = stringifyPathParams(pathParams);
      const inferredPath = inferLocationPathFromRoutes(routes);
      const computedPath =
        typeof userPath === 'function'
          ? userPath(inferredPath, stringifiedPathParams ?? {})
          : userPath;
      const path = computedPath ?? inferredPath;

      initialEntries.push(
        entryOf(generatePath(path, stringifiedPathParams), searchParams, hash, state),
      );
    }

    initialIndex ??= initialEntries.length - 1;

    return {
      initialEntries,
      initialIndex,
    };
  }

  const { path: userPath, pathParams, searchParams, hash, state } = location ?? {};

  const stringifiedPathParams = stringifyPathParams(pathParams);
  const inferredPath = inferLocationPathFromRoutes(routes);
  const computedPath =
    typeof userPath === 'function' ? userPath(inferredPath, stringifiedPathParams ?? {}) : userPath;
  const path = computedPath ?? inferredPath;

  const initialIndex = 0;
  const initialEntries: InitialEntry[] = [
    entryOf(generatePath(path, stringifiedPathParams), searchParams, hash, state),
  ];

  return {
    initialEntries,
    initialIndex,
  };
}

function entryOf(
  pathname: string,
  searchParams: LocationParameters['searchParams'],
  hash: string | undefined,
  state: unknown,
): InitialEntry {
  const entry: Exclude<InitialEntry, string> = {
    pathname,
    search: new URLSearchParams(searchParams).toString(),
    state,
  };
  if (hash !== undefined) entry.hash = hash;
  return entry;
}

function stringifyPathParams(
  pathParams: Record<string, string | number> | undefined,
): Record<string, string> | undefined {
  if (pathParams === undefined) return undefined;

  return Object.fromEntries(
    Object.entries(pathParams).map(([name, value]) => [name, String(value)]),
  );
}

function inferLocationPathFromRoutes(routes: RouterRoute[] = [], basePath = '/'): string {
  const [obviousRoute] = routes;
  if (routes.length !== 1 || obviousRoute === undefined) return basePath;

  const pathToObviousRoute = appendPathSegment(basePath, obviousRoute.path);

  if (obviousRoute.children === undefined || obviousRoute.children.length === 0)
    return pathToObviousRoute;

  return inferLocationPathFromRoutes(obviousRoute.children, pathToObviousRoute);
}

function appendPathSegment(basePath: string, pathSegment = ''): string {
  const blankValues = new Set(['', '/']);
  const basePathParts = basePath.split('/').filter((s) => !blankValues.has(s));
  const pathSegmentParts = pathSegment.split('/').filter((s) => !blankValues.has(s));

  const parts = [...basePathParts, ...pathSegmentParts];

  return `/${parts.join('/')}`;
}
