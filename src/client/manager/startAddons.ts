/** Connects the addon registry to the manager: essentials first, then every registered addon. */
import type { App } from './app';
import { managerContext } from './context';
import { registerEssentials } from './essentials';
import { startRegistry } from './registry';
import { state, store } from './state';
import { notify } from './ui';

export function startAddons(app: App): void {
  registerEssentials(app);
  startRegistry({
    getContext: managerContext,
    setGlobals: (patch) => {
      app.setGlobals(patch);
    },
    updateArgs: (patch) => {
      Object.assign(state.args, patch);
      app.post({ type: 'updateArgs', args: patch });
    },
    resetArgs: (keys) => {
      app.post(keys === undefined ? { type: 'resetArgs' } : { type: 'resetArgs', keys });
    },
    selectStory: (id) => {
      app.select(id);
    },
    rerun: () => {
      app.post({ type: 'rerun' });
    },
    emit: (event, payload) => {
      app.post({ type: 'addonEvent', event, payload });
    },
    refresh: () => {
      app.renderToolbar();
      app.renderPanel();
    },
    storeGet: store.get,
    storeSet: store.set,
    notify,
  });
}

/** Starts the UI. Called by the generated manager entry after every addon module registered. */
