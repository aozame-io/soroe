import { addons } from '@soroe/soroe/manager';

// No `theme` here: the dark mode addon sets the light or the dark one (./preview.tsx)
addons.setConfig({
  // Only the pages and the basic components are open at first
  sidebar: { collapsedRoots: ['forms', 'data', 'commerce'] },
});
