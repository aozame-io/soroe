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
 * The UI has no framework: `render` returns DOM nodes (build them with `h`, or render your own
 * framework into an element you return) instead of React elements.
 */
export { h, icon, type IconName } from './client/manager/dom';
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
export type { ManagerConfig } from './client/manager/registry';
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
} from './statusStore';
export type { SidebarItem, SidebarOptions } from './client/manager/sidebar';
export { controlOrMetaKey, type KeyCollection } from './client/manager/shortcut';
export { toolButton, toolMenu, toolSeparator, type MenuItem } from './client/manager/widgets';
export { toolSelect, type SelectItem } from './client/manager/toolSelect';
