/** Addons panel below the canvas: tabs + the active tab's view. */
import type { App } from './app';
import { isChanged, renderControls } from './controls';
import { h } from './dom';
import { applyLayout } from './layout';
import { actionsView, codeView, interactionsView } from './panelViews';
import { PANEL_TABS, state, store, type PanelTab } from './state';
import { panelBody, panelTabs } from './ui';

const LABELS: Record<PanelTab, string> = {
  controls: 'Controls',
  actions: 'Actions',
  interactions: 'Interactions',
  code: 'Code',
};

function countOf(tab: PanelTab): number {
  if (tab === 'controls') return Object.keys(state.argTypes).length;
  if (tab === 'actions') return state.actions.length;
  if (tab === 'interactions') return state.play?.steps.length ?? 0;
  return 0;
}

function tabButton(app: App, tab: PanelTab): HTMLElement {
  const active = state.panelTab === tab;
  const count = countOf(tab);
  return h(
    'button',
    {
      role: 'tab',
      class: `wc-tab ${active ? 'is-active' : ''}`,
      'aria-selected': String(active),
      onClick: () => {
        state.panelTab = tab;
        store.set('panelTab', tab);
        app.renderPanel();
      },
    },
    LABELS[tab],
    count > 0 ? h('span', { class: 'wc-count' }, String(count)) : null,
    tab === 'interactions' && state.play !== undefined
      ? h('span', { class: `wc-dot is-${state.play.status}` })
      : null,
  );
}

/** While the user is typing in a control, only refresh the "changed" markers instead of re-rendering. */
function markChanged(): void {
  for (const tr of panelBody.querySelectorAll('tbody tr')) {
    const key = tr.querySelector('.wc-col-name span')?.textContent ?? '';
    if (key !== '')
      tr.classList.toggle('is-changed', isChanged(state.args[key], state.initialArgs[key]));
  }
}

function controlsView(app: App): HTMLElement {
  return renderControls({
    args: state.args,
    initialArgs: state.initialArgs,
    argTypes: state.argTypes,
    onChange: (patch) => {
      Object.assign(state.args, patch);
      app.post({ type: 'updateArgs', args: patch });
    },
    onReset: (keys) =>
      app.post(keys === undefined ? { type: 'resetArgs' } : { type: 'resetArgs', keys }),
  });
}

export function renderPanel(app: App): void {
  panelTabs.replaceChildren(...PANEL_TABS.map((tab) => tabButton(app, tab)));
  applyLayout(app);
  const tab = state.panelTab;
  if (tab === 'controls') {
    if (state.error !== undefined && Object.keys(state.argTypes).length === 0) {
      panelBody.replaceChildren(h('pre', { class: 'wc-error' }, state.error.message));
      return;
    }
    const editing =
      panelBody.contains(document.activeElement) &&
      panelBody.querySelector('.wc-controls') !== null;
    if (editing) markChanged();
    else panelBody.replaceChildren(controlsView(app));
    return;
  }
  const views = { actions: actionsView, interactions: interactionsView, code: codeView } as const;
  panelBody.replaceChildren(views[tab](app));
}
