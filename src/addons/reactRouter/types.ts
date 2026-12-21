// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import type { JSX, ReactElement } from 'react';
import type { HydrationState, RouteObject, createMemoryRouter } from 'react-router';

type Merge<T> = { [K in keyof T]: T[K] } & {};
type FutureConfigRouter = NonNullable<Parameters<typeof createMemoryRouter>[1]>['future'];

type StoryRouteIdentifier = { useStoryElement?: boolean };

export type RouterRoute = Omit<RouteObject, 'children'> & {
  children?: RouterRoute[];
} & StoryRouteIdentifier;

export type RouterParameters = {
  hydrationData?: HydrationState;
  routing?: string | RouterRoute | [RouterRoute, ...RouterRoute[]];
  future?: Partial<NonNullable<FutureConfigRouter>>;
  fallback?: JSX.Element;
};

export type LocationParameters<
  PathParams extends Record<string, string | number> = Record<string, string | number>,
> = {
  path?:
    | string
    | ((
        inferredPath: string,
        pathParams: { [Key in keyof PathParams]: string },
      ) => string | undefined);
  pathParams?: PathParams;
  searchParams?: ConstructorParameters<typeof URLSearchParams>[0];
  hash?: string;
  state?: unknown;
};

export type NavigationHistoryEntry = LocationParameters & { isInitialLocation?: boolean };

export type RouteDefinitionObject = Merge<Omit<RouteObject, 'children'> & StoryRouteIdentifier>;
export type NonIndexRouteDefinitionObject = RouteDefinitionObject & { index?: false };
export type RouteDefinition = ReactElement | RouteDefinitionObject;
export type NonIndexRouteDefinition = ReactElement | NonIndexRouteDefinitionObject;

export type RoutingHelper = (...args: never[]) => [RouterRoute, ...RouterRoute[]];
