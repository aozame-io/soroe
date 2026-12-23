import { addons } from '@soroe/soroe/manager';

import { theme } from './theme';

addons.setConfig({
  theme,
  // Sheet names in capitals
  sidebar: { renderLabel: ({ name, type }) => (type === 'root' ? undefined : name.toUpperCase()) },
});
