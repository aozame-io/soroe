import { addons } from '@soroe/soroe/manager';

import { theme } from './theme';

addons.setConfig({
  theme,
  // The panel is a second column
  panelPosition: 'right',
  rightPanelWidth: 420,
});
