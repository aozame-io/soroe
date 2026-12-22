import {
  defaultConfig,
  type TagBadgeParameters,
} from '@soroe/soroe/addons/tag-badges/manager-helpers';
import { addons } from '@soroe/soroe/manager';

const sidebarAndDocs = (badge: TagBadgeParameters[number]): TagBadgeParameters[number] => ({
  ...badge,
  display: { ...badge.display, toolbar: false },
});

addons.setConfig({
  navSize: 280,
  panelPosition: 'right',
  rightPanelWidth: 340,
  bottomPanelHeight: 270,
  // Room for the addons' menus on a laptop screen: badges show in the sidebar and on docs pages
  // (Alt+R draws the story again, Alt+F goes full screen)
  toolbar: {
    renderTime: { hidden: true },
    remount: { hidden: true },
    fullscreen: { hidden: true },
    eject: { hidden: true },
    copy: { hidden: true },
  },
  tagBadges: [
    {
      tags: { prefix: 'status' },
      badge: ({ getTagSuffix, tag }) => ({
        text: getTagSuffix(tag) === 'ready' ? 'Ready' : 'In review',
        style: getTagSuffix(tag) === 'ready' ? 'green' : 'orange',
        tooltip: { title: 'Design status', desc: 'A badge this project defines itself.' },
      }),
      display: { sidebar: false, toolbar: false, mdx: true },
    },
    ...defaultConfig.map((badge) => sidebarAndDocs(badge)),
  ] satisfies TagBadgeParameters,
});
