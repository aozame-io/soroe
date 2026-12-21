// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import { useRef } from 'react';
import { useLocation, useNavigationType, useParams, useSearchParams } from 'react-router';

import { EVENTS } from '../constants';
import type {
  RouterNavigationEvent,
  RouterNavigationEventName,
  RouteMatchesData,
} from '../panelTypes';
import { searchParamsToRecord } from '../utils/searchParamsToRecord';
import { useCurrentUrl } from './useCurrentUrl';
import { useDeepRouteMatches } from './useDeepRouteMatches';

/** Builds the data of the events sent when the story loads, navigates or matches deeper routes. */
export function useNavigationEventBuilder(): (
  eventName: RouterNavigationEventName,
) => RouterNavigationEvent {
  const eventCount = useRef(0);
  const location = useLocation();
  const params = useParams();
  const [search] = useSearchParams();
  const navigationType = useNavigationType();
  const matches = useDeepRouteMatches();

  const searchParams = searchParamsToRecord(search);
  const currentUrl = useCurrentUrl();

  const matchesData: RouteMatchesData = matches.map((routeMatch) => {
    const match: RouteMatchesData[number] = { path: routeMatch.route.path };

    if (Object.keys(routeMatch.params).length > 0) {
      match.params = routeMatch.params;
    }

    return match;
  });

  const locationData = {
    url: currentUrl,
    path: location.pathname,
    routeParams: params,
    searchParams,
    hash: location.hash,
    routeState: location.state as unknown,
    routeMatches: matchesData,
  };

  return (eventName: RouterNavigationEventName): RouterNavigationEvent => {
    eventCount.current += 1;
    const key = `${eventName}_${eventCount.current}`;

    switch (eventName) {
      case EVENTS.STORY_LOADED: {
        return { key, type: eventName, data: locationData };
      }

      case EVENTS.NAVIGATION: {
        return { key, type: eventName, data: { ...locationData, navigationType } };
      }

      case EVENTS.ROUTE_MATCHES: {
        return { key, type: eventName, data: { matches: matchesData } };
      }
      default: {
        return eventName satisfies never;
      }
    }
  };
}
