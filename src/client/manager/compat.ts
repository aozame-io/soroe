/**
 * Storybook-shaped entry points (`addons.register`, `addons.add`, `addons.setConfig`,
 * `addons.getChannel`, `types`), on top of the registry. Panels and tools still render DOM nodes.
 */
import {
  getConfig,
  listen,
  register,
  send,
  setConfig,
  type ManagerApi,
  type ManagerContext,
} from './registry';

export const types = { PANEL: 'panel', TOOL: 'tool' } as const;

type Render = (ctx: ManagerContext, el: HTMLElement) => Node | string | null | undefined;

export type AddonSpec =
  | {
      type: typeof types.PANEL;
      title: string;
      render: Render;
      match?: (ctx: ManagerContext) => boolean;
      paramKey?: string;
      order?: number;
    }
  | {
      type: typeof types.TOOL;
      title?: string;
      render: (ctx: ManagerContext) => Node | (Node | null)[] | null;
      match?: (ctx: ManagerContext) => boolean;
      paramKey?: string;
      order?: number;
    };

function add(id: string, spec: AddonSpec): void {
  register(id, (api: ManagerApi) => {
    const common = {
      id,
      ...(spec.match === undefined ? {} : { match: spec.match }),
      ...(spec.paramKey === undefined ? {} : { paramKey: spec.paramKey }),
      ...(spec.order === undefined ? {} : { order: spec.order }),
    };
    if (spec.type === types.PANEL)
      api.addPanel({ ...common, title: spec.title, render: spec.render });
    else api.addTool({ ...common, render: spec.render });
  });
}

const channel = {
  emit: send,
  on: (event: string, handler: (payload: unknown) => void): (() => void) => listen(event, handler),
};

export const addons = {
  register,
  add,
  setConfig,
  getConfig,
  getChannel: (): typeof channel => channel,
};
