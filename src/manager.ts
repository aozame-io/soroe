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
export { icon, toolButton, toolMenu, type IconName, type MenuItem } from './ui/common/icons';
export {
  addons,
  types,
  type Addon,
  type Addon_BaseType,
  type Addon_PageType,
  type AddonRenderOptions,
} from './ui/manager/storybookApi';
export type {
  API,
  AddonShortcut,
  Channel,
  Notification,
  RenderData,
  StoryData,
} from './ui/manager/apiTypes';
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
} from './ui/manager/hooks';
export {
  setSearchSource as experimental_setSearchSource,
  type ManagerConfig,
} from './ui/manager/registry';
export type { SearchFinding, SearchSource } from './ui/manager/search/searchSource';
export {
  experimental_getStatusStore,
  experimental_useStatusStore,
  internal_fullStatusStore,
} from './ui/manager/statusApi';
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
} from './shared/status/statusStore';
export type { SidebarItem, SidebarOptions } from './ui/manager/sidebar/sidebarOptions';
export { controlOrMetaKey, type KeyCollection } from './ui/manager/settings/shortcut';
