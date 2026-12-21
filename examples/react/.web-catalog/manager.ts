/**
 * Catalog UI settings, like `.storybook/manager.ts`. Without a `theme` the UI follows the OS
 * light / dark setting. To brand it:
 *
 *   import { create } from 'web-catalog/theming';
 *   addons.setConfig({ theme: create({ base: 'dark', brandTitle: 'Acme UI', colorSecondary: '#3fb950' }) });
 */
import { addons } from 'web-catalog/manager';

addons.setConfig({
  selectedPanel: 'controls',
  bottomPanelHeight: 300,
});
