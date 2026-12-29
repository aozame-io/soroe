import type { TagBadgeParameters } from '@soroe/soroe/addons/tag-badges/manager-helpers';
import { addons } from '@soroe/soroe/manager';

/** Quiet badges: gray on any background, in light and dark. */
const style = {
  color: 'inherit',
  backgroundColor: 'transparent',
  borderColor: 'currentColor',
  opacity: 0.7,
};

addons.setConfig({
  // Room for the name beside the icon: a narrower sidebar has only the icon
  navSize: 300,
  bottomPanelHeight: 270,
  // A first visit shows the components in the reader's language, where there is a translation
  componentLocale: 'browser',
  // The render time of a story, which a catalog has to ask for
  toolbar: { renderTime: { hidden: false } },
  // In the sidebar only what changes how you use a component; the rest is on its docs page
  tagBadges: [
    {
      tags: 'deprecated',
      badge: { text: 'Deprecated', style, tooltip: 'Do not use it in new pages.' },
      display: { toolbar: false },
    },
    {
      tags: { prefix: 'status' },
      badge: ({ getTagSuffix, tag }) => ({
        text: getTagSuffix(tag) === 'ready' ? 'Ready' : 'In review',
        style,
        tooltip: { title: 'Design status', desc: 'A badge this project defines itself.' },
      }),
      display: { sidebar: false, toolbar: false, mdx: true },
    },
    {
      tags: { prefix: 'version' },
      badge: ({ getTagSuffix, tag }) => ({ text: getTagSuffix(tag) ?? '', style }),
      display: { sidebar: false, toolbar: false, mdx: true },
    },
  ] satisfies TagBadgeParameters,
});
