/** Cross-module actions of the manager, wired together in main.ts. */
import type { Globals } from '../../types';
import type { ToPreview } from '../channel';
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
