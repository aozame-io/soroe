/**
 * Catalog UI settings, like `.storybook/manager.ts`. Without a `theme` the UI follows the OS
 * light / dark setting. To brand it:
 *
 *   import { create } from '@soroe/soroe/theming';
 *   addons.setConfig({ theme: create({ base: 'dark', brandTitle: 'Sample UI', colorSecondary: '#3fb950' }) });
 */
import { addons } from '@soroe/soroe/manager';

addons.setConfig({
  selectedPanel: 'controls',
  bottomPanelHeight: 300,
});
