/** Addons panel below the canvas: one tab per registered panel, and the active panel's view. */
import type { App } from './app';
import { h } from './dom';
import { applyLayout } from './layout';
import { visiblePanels, type PanelSpec } from './registry';
import { state, store } from './state';
import { panelBody, panelTabs } from './ui';

function tabButton(app: App, panel: PanelSpec, active: boolean): HTMLElement {
  const ctx = app.context();
  const badge = panel.badge?.(ctx);
  const status = panel.status?.(ctx);
  return h(
    'button',
    {
      role: 'tab',
      class: `soroe-tab ${active ? 'is-active' : ''}`,
      'aria-selected': String(active),
      'data-panel': panel.id,
      onClick: () => {
        state.panelTab = panel.id;
        store.set('panelTab', panel.id);
        app.renderPanel();
      },
    },
    typeof panel.title === 'function' ? (panel.title() ?? panel.id) : panel.title,
    badge === undefined || badge === 0 || badge === ''
      ? null
      : h('span', { class: 'soroe-count' }, String(badge)),
    status === undefined ? null : h('span', { class: `soroe-dot is-${status}` }),
  );
}

export function renderPanel(app: App): void {
  const ctx = app.context();
  const panels = visiblePanels(ctx);
  const active = panels.find((p) => p.id === state.panelTab) ?? panels[0];
  panelTabs.replaceChildren(...panels.map((p) => tabButton(app, p, p === active)));
  state.activePanel = active?.id;
  applyLayout(app);
  if (active === undefined) {
    panelBody.replaceChildren();
    delete panelBody.dataset['panel'];
    return;
  }
  // A panel only gets to keep its previous DOM when it drew it.
  if (panelBody.dataset['panel'] !== active.id) {
    panelBody.replaceChildren();
    panelBody.dataset['panel'] = active.id;
    panelBody.scrollTop = 0;
  }
  try {
    const out = active.render(ctx, panelBody);
    // Returning the node that is already shown keeps it (and its state) in place.
    const kept =
      out instanceof Node && out.parentNode === panelBody && panelBody.childNodes.length === 1;
    if (!kept) panelBody.replaceChildren(out ?? '');
  } catch (error) {
    console.error(`[soroe] panel "${active.id}" failed to render`, error);
    panelBody.replaceChildren(h('pre', { class: 'soroe-error' }, String(error)));
  }
}
