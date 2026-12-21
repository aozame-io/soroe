/**
 * Tag badges addon (manager): badges for tags next to sidebar entries and in the toolbar. Reads the
 * same `tagBadges` / `tagBadgesOptions` manager config as `storybook-addon-tag-badges`.
 */
import { addons, types } from '../../manager';
import { readConfig, renderAriaLabel, renderLabel, Tool } from './labels';
import { KEY } from './shared';

const ADDON_ID = 'storybook/addon-tag-badges';

addons.register(ADDON_ID, (api) => {
  const userSidebar = addons.getConfig().sidebar;
  const ours = userSidebar?.renderLabel === undefined || userSidebar.renderLabel === renderLabel;
  addons.setConfig({
    [KEY]: readConfig(),
    sidebar: { ...(ours ? { renderLabel, renderAriaLabel } : {}), ...userSidebar },
  });
  addons.add(`${ADDON_ID}/tool`, {
    type: types.TOOL,
    title: 'Tag Badges',
    render: () => Tool(api),
  });
});
