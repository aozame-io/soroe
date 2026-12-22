/**
 * Tag badges addon (manager): badges for tags next to sidebar entries and in the toolbar. Reads the
 * same `tagBadges` / `tagBadgesOptions` manager config as `storybook-addon-tag-badges`.
 */
import { isRecord, stringArray, stringOr } from '../../guards';
import { addons, types } from '../../manager';
import { readConfig, renderAriaLabel, renderLabel, Tool } from './labels';
import { ADDON_ID, badgesFor, BADGES_REQUEST, BADGES_RESPONSE, KEY } from './shared';

addons.register(ADDON_ID, (api) => {
  api.on(BADGES_REQUEST, (request: unknown) => {
    if (!isRecord(request)) return;
    const { requestId } = request;
    const entry = {
      type: stringOr(request['type'], 'component'),
      tags: stringArray(request['tags']) ?? [],
    };
    // A link's `onClick` cannot go to the page
    // oxlint-disable-next-line unicorn/prefer-structured-clone -- structuredClone は関数で例外になる
    const badges: unknown = JSON.parse(JSON.stringify(badgesFor(readConfig(), 'mdx', entry)));
    api.emit(BADGES_RESPONSE, { requestId, badges });
  });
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
