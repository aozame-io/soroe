// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/ui/addons/reactRouter/LICENSE). Changed for soroe: stricter types,
// soroe's preview API instead of Storybook's, and `?` and `#` are not doubled (React Router's
// `search` and `hash` start with them; those of an initial entry may not).
import { useLocation } from 'react-router';

export const useCurrentUrl = () => {
  const location = useLocation();

  let url = location.pathname;

  if (location.search.length > 0) {
    url += `?${location.search.replace(/^\?/u, '')}`;
  }

  if (location.hash.length > 0) {
    url += `#${location.hash.replace(/^#/u, '')}`;
  }

  return url;
};
