// Ported from storybook-addon-remix-react-router 8.0.0, Apache-2.0, Copyright (c) 2023-Present
// Jonathan MASSUCHETTI (src/addons/reactRouter/LICENSE). Changed for web-catalog: stricter types,
// and web-catalog's preview API instead of Storybook's.
import { useLocation } from 'react-router';

export const useCurrentUrl = () => {
  const location = useLocation();

  let url = location.pathname;

  if (location.search.length > 0) {
    url += `?${location.search}`;
  }

  if (location.hash.length > 0) {
    url += `#${location.hash}`;
  }

  return url;
};
