/** @jsxRuntime automatic */
/** @jsxImportSource react */
// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/ui/addons/reactRouter/LICENSE). Changed for soroe: stricter types,
// and soroe's preview API instead of Storybook's.
// The events are sent while rendering, keyed by refs, so that each navigation is logged once even
// when the story renders again (ported as is from storybook-addon-remix-react-router).
// oxlint-disable react/refs
import { useRef, type ReactNode } from 'react';
import { useLocation, type RouteMatch } from 'react-router';

import { addons } from '../../../../previewApi';
import { EVENTS } from '../constants';
import { useDeepRouteMatches } from '../hooks/useDeepRouteMatches';
import { useNavigationEventBuilder } from '../hooks/useNavigationEventBuilder';
import { useStory } from '../hooks/useStory';
import { emitEvent } from '../utils/emitEvent';

export function RouterLogger(): ReactNode {
  const { renderStory } = useStory();
  const channel = addons.getChannel();
  const location = useLocation();
  const matches = useDeepRouteMatches();

  const buildEventData = useNavigationEventBuilder();

  const storyLoadedEmittedLocationKeyRef = useRef<string | undefined>(undefined);
  const lastNavigationEventLocationKeyRef = useRef<string | undefined>(undefined);
  const lastRouteMatchesRef = useRef<RouteMatch[] | undefined>(undefined);

  const storyLoaded = storyLoadedEmittedLocationKeyRef.current !== undefined;
  const shouldEmitNavigationEvents =
    storyLoaded && location.key !== storyLoadedEmittedLocationKeyRef.current;

  if (shouldEmitNavigationEvents && lastNavigationEventLocationKeyRef.current !== location.key) {
    emitEvent(channel, EVENTS.NAVIGATION, buildEventData(EVENTS.NAVIGATION));
    lastNavigationEventLocationKeyRef.current = location.key;
  }

  if (shouldEmitNavigationEvents && matches.length > 0 && matches !== lastRouteMatchesRef.current) {
    emitEvent(channel, EVENTS.ROUTE_MATCHES, buildEventData(EVENTS.ROUTE_MATCHES));
  }

  if (!storyLoaded && matches.length > 0) {
    emitEvent(channel, EVENTS.STORY_LOADED, buildEventData(EVENTS.STORY_LOADED));
    storyLoadedEmittedLocationKeyRef.current = location.key;
    lastRouteMatchesRef.current = matches;
  }

  lastRouteMatchesRef.current = matches;

  return <>{renderStory()}</>;
}

RouterLogger.displayName = 'RouterLogger';
