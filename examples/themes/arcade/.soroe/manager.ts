import { addons } from '@soroe/soroe/manager';

import { theme } from './theme';

addons.setConfig({
  theme,
  sidebar: { renderLabel: ({ name }) => name.toUpperCase() },
});
