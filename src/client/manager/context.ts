/** Snapshot of the manager state handed to panels, tools and addon listeners. */
import type { ManagerContext } from './registry';
import { state } from './state';

export function managerContext(): ManagerContext {
  return {
    storyId: state.selectedId,
    entry: state.selectedId === undefined ? undefined : state.index.entries[state.selectedId],
    viewMode: state.viewMode,
    args: state.args,
    initialArgs: state.initialArgs,
    argTypes: state.argTypes,
    parameters: state.parameters,
    globals: { ...state.globals, ...state.storyGlobals },
    storyGlobals: state.storyGlobals,
    userGlobals: state.globals,
    globalTypes: state.globalTypes,
  };
}
