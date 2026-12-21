// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import { createContext, type ReactNode } from 'react';

import type { ReactRouterAddonStoryParameters } from '../components/ReactRouterDecorator';

export type StoryContextValue = {
  renderStory: () => ReactNode;
  addonParameters: ReactRouterAddonStoryParameters;
};

export const StoryContext = createContext<StoryContextValue | undefined>(undefined);
