/** Cross-module actions of the manager, wired together in main.ts. */
import type { ToPreview } from '../../shared/channel/channel';
import type { Globals } from '../../shared/types';
import type { ManagerContext } from './registry';

export type App = {
  post: (msg: ToPreview) => void;
  select: (id: string, push?: boolean) => void;
  setGlobals: (patch: Globals) => void;
  renderSidebar: () => void;
  renderPanel: () => void;
  renderToolbar: () => void;
  context: () => ManagerContext;
};
