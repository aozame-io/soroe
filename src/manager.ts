/**
 * `@soroe/soroe/manager`: the API for the manager half of an addon, with the same names as
 * Storybook's `storybook/manager-api`.
 *
 *   import { addons, types, useParameter, h } from '@soroe/soroe/manager';
 *
 *   addons.register('acme/notes', () => {
 *     addons.add('acme/notes/panel', {
 *       type: types.PANEL,
 *       title: 'Notes',
 *       paramKey: 'notes',
 *       render: () => h('p', null, useParameter('notes', 'No notes')),
 *     });
 *   });
 *
 * `render` returns DOM nodes (build them with `h`, or render your own framework into an element you
 * return) instead of React elements.
 */
export { h, toolSelect, toolSeparator, type SelectItem } from '#ui';
// oxlint-disable-next-line typescript/no-deprecated -- 非推奨なのは toolButton の古い呼び方だけ。書き出しは使っているうちに入らない
export { icon, toolButton, toolMenu, type IconName, type MenuItem } from './client/icons';
export {
  addons,
  types,
  type API,
  type Addon,
  type Addon_BaseType,
  type Addon_PageType,
  type AddonRenderOptions,
  type AddonShortcut,
  type Channel,
  type Notification,
  type RenderData,
  type StoryData,
} from './client/manager/storybookApi';
export {
  useAddonState,
  useArgs,
  useArgTypes,
  useChannel,
  useGlobals,
  useGlobalTypes,
  useParameter,
  useSharedState,
  useStorybookApi,
  useStorybookState,
  type StorybookState,
} from './client/manager/hooks';
export {
  setSearchSource as experimental_setSearchSource,
  type ManagerConfig,
} from './client/manager/registry';
export type { SearchFinding, SearchSource } from './client/manager/search/searchSource';
export {
  experimental_getStatusStore,
  experimental_useStatusStore,
  internal_fullStatusStore,
} from './client/manager/statusApi';
export {
  CHANGE_DETECTION_STATUS_TYPE_ID,
  REVIEW_STATUS_TYPE_ID,
  type Status,
  type StatusByTypeId,
  type StatusesByStoryIdAndTypeId,
  type StatusStore,
  type StatusStoreByTypeId,
  type StatusTypeId,
  type StatusValue,
} from './status/statusStore';
export type { SidebarItem, SidebarOptions } from './client/manager/sidebar/sidebarOptions';
export { controlOrMetaKey, type KeyCollection } from './client/manager/settings/shortcut';
