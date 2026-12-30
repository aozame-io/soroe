/** Snapshot of the manager state handed to panels, tools and addon listeners. */
import type { ManagerContext } from './registry';
import { isGrid, state } from './state';

export function managerContext(): ManagerContext {
  // The story behind the grid fixes nothing there
  const storyGlobals = isGrid(state.page) ? {} : state.storyGlobals;
  return {
    storyId: state.selectedId,
    entry: state.selectedId === undefined ? undefined : state.index.entries[state.selectedId],
    viewMode: state.viewMode,
    args: state.args,
    initialArgs: state.initialArgs,
    argTypes: state.argTypes,
    parameters: state.parameters,
    globals: { ...state.globals, ...storyGlobals },
    storyGlobals,
    userGlobals: state.globals,
    globalTypes: state.globalTypes,
  };
}
