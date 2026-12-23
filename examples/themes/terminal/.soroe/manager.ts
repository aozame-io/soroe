import { addons } from '@soroe/soroe/manager';

import { theme } from './theme';

addons.setConfig({
  theme,
  // Entries read like file names: "Orders Tab" becomes "orders-tab"
  sidebar: { renderLabel: ({ name }) => name.toLowerCase().replaceAll(' ', '-') },
});
