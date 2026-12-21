/**
 * `web-catalog/manager`: the API for the manager half of an addon (runs in the catalog UI).
 *
 *   import { register, h, toolButton } from 'web-catalog/manager';
 *
 *   register('acme/notes', (api) => {
 *     api.addPanel({
 *       id: 'acme/notes',
 *       title: 'Notes',
 *       match: (ctx) => ctx.parameters['notes'] !== undefined,
 *       render: (ctx) => h('p', null, String(ctx.parameters['notes'])),
 *     });
 *   });
 *
 * The UI is framework-free: panels and tools return DOM nodes (build them with `h`, or mount
 * your own framework into the element a panel receives).
 */
export { h, icon, type IconName } from './client/manager/dom';
export { addons, types, type AddonSpec } from './client/manager/compat';
export {
  register,
  type ManagerApi,
  type ManagerConfig,
  type ManagerContext,
  type PanelSpec,
  type ShortcutSpec,
  type ToolSpec,
} from './client/manager/registry';
export {
  toolButton,
  toolMenu,
  toolSelect,
  toolSeparator,
  type MenuItem,
  type SelectItem,
} from './client/manager/widgets';
