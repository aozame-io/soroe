import type { TagBadgeParameters } from '@soroe/soroe/addons/tag-badges/manager-helpers';
import { addons } from '@soroe/soroe/manager';

/** Quiet badges: gray on any background, in light and dark. */
const style = {
  color: 'inherit',
  backgroundColor: 'transparent',
  borderColor: 'currentColor',
  opacity: 0.7,
};

/** The words of the badges in the other languages of the catalog. */
const BADGES: Record<string, Record<string, string>> = {
  ja: {
    Deprecated: '非推奨',
    'Do not use it in new pages.': '新しいページでは使わないでください。',
    Ready: '利用可',
    'In review': 'レビュー中',
    'Design status': 'デザインの状態',
    'A badge this project defines itself.': 'このプロジェクトが自分で決めたバッジです。',
  },
  'zh-CN': {
    Deprecated: '已弃用',
    'Do not use it in new pages.': '请不要在新页面中使用。',
    Ready: '可以使用',
    'In review': '审核中',
    'Design status': '设计状态',
    'A badge this project defines itself.': '由本项目自己定义的徽章。',
  },
};
let locale = (): unknown => undefined;
addons.register('showcase/badges', (api) => {
  locale = () => api.getGlobals().locale;
});
const word = (text: string): string => BADGES[String(locale())]?.[text] ?? text;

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
      badge: () => ({
        text: word('Deprecated'),
        style,
        tooltip: word('Do not use it in new pages.'),
      }),
      display: { toolbar: false },
    },
    {
      tags: { prefix: 'status' },
      badge: ({ getTagSuffix, tag }) => ({
        text: word(getTagSuffix(tag) === 'ready' ? 'Ready' : 'In review'),
        style,
        tooltip: {
          title: word('Design status'),
          desc: word('A badge this project defines itself.'),
        },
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
