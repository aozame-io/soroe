// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/ui/addons/reactRouter/LICENSE). Changed for soroe: stricter types,
// and soroe's preview API instead of Storybook's.
import { useContext } from 'react';
import type { RouteMatch } from 'react-router';

import { DeepRouteMatchesContext } from '../contexts/DeepRouteMatchesContext';

export function useDeepRouteMatches(): RouteMatch[] {
  return useContext(DeepRouteMatchesContext);
}
