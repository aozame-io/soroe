// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/ui/addons/reactRouter/LICENSE). Changed for soroe: stricter types,
// and soroe's preview API instead of Storybook's.
import { useContext } from 'react';

import { StoryContext, type StoryContextValue } from '../contexts/StoryContext';

export function useStory(): StoryContextValue {
  const contextValue = useContext(StoryContext);
  if (contextValue === undefined) {
    throw new Error('useStory should be used inside <StoryContext>');
  }
  return contextValue;
}
