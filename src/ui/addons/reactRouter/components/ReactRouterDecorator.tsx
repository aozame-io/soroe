/** @jsxRuntime automatic */
/** @jsxImportSource react */
// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/ui/addons/reactRouter/LICENSE). Changed for soroe: stricter types,
// and soroe's preview API instead of Storybook's.
import { useMemo, type ReactNode } from 'react';

import { DeepRouteMatchesContext } from '../contexts/DeepRouteMatchesContext';
import { StoryContext } from '../contexts/StoryContext';
import { useRouteContextMatches } from '../hooks/useRouteContextMatches';
import type { LocationParameters, NavigationHistoryEntry, RouterParameters } from '../types';
import { castParametersV2 } from '../utils/castParametersV2';
import { StoryRouter } from './StoryRouter';

export type ReactRouterDecoratorProps = {
  renderStory: () => ReactNode;
  rawAddonParameters: Record<string, unknown> | undefined;
};

export type ReactRouterAddonStoryParameters =
  | (RouterParameters & {
      location?: LocationParameters;
      navigationHistory?: never;
    })
  | (RouterParameters & {
      location?: never;
      navigationHistory: [NavigationHistoryEntry, ...NavigationHistoryEntry[]];
    });

export function ReactRouterDecorator({
  renderStory,
  rawAddonParameters,
}: ReactRouterDecoratorProps): ReactNode {
  const deepRouteMatches = useRouteContextMatches();

  // Normalizing on every render would produce a brand new object each time, hence a brand new
  // router each time, so the result is memoized on the parameters given by Storybook.
  const addonParameters = useMemo(() => castParametersV2(rawAddonParameters), [rawAddonParameters]);

  const storyContextValue = useMemo(
    () => ({ renderStory, addonParameters }),
    [renderStory, addonParameters],
  );

  return (
    <StoryContext.Provider value={storyContextValue}>
      <DeepRouteMatchesContext.Provider value={deepRouteMatches}>
        <StoryRouter />
      </DeepRouteMatchesContext.Provider>
    </StoryContext.Provider>
  );
}
