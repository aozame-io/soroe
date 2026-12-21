// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
/** The events the decorator sends to the React Router panel. */
import type { NavigationType } from 'react-router';

import type { EVENTS } from './constants';

export type RouteMatchesData = {
  path?: string | undefined;
  params?: Record<string, string | undefined>;
}[];

export type RouterNavigationEventName =
  | typeof EVENTS.NAVIGATION
  | typeof EVENTS.STORY_LOADED
  | typeof EVENTS.ROUTE_MATCHES;
type RouterDataEventName =
  | typeof EVENTS.ACTION_INVOKED
  | typeof EVENTS.ACTION_SETTLED
  | typeof EVENTS.LOADER_INVOKED
  | typeof EVENTS.LOADER_SETTLED;

type LocationData = {
  url: string;
  path: string;
  routeParams: Record<string, string | undefined>;
  searchParams: Record<string, string | string[]>;
  hash: string;
  routeState: unknown;
  routeMatches: RouteMatchesData;
};

export type RouterNavigationEvent =
  | { key: string; type: typeof EVENTS.STORY_LOADED; data: LocationData }
  | {
      key: string;
      type: typeof EVENTS.NAVIGATION;
      data: LocationData & { navigationType: NavigationType };
    }
  | { key: string; type: typeof EVENTS.ROUTE_MATCHES; data: { matches: RouteMatchesData } };

export type RouterDataEvent = { key: string; type: RouterDataEventName; data: unknown };
