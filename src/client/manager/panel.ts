/** Addons panel below the canvas: one tab per registered panel, and the active panel's view. */
import { badge, dot, errorBox, tab } from '#ui';

import type { App } from './app';
import { applyLayout } from './layout';
import { PLAY_TONES } from './playTones';
import { visiblePanels, type PanelSpec } from './registry';
import { state, store } from './state';
import { panelBody, panelTabs } from './ui';

function tabButton(app: App, panel: PanelSpec, active: boolean): HTMLElement {
  const ctx = app.context();
  const count = panel.badge?.(ctx);
  const status = panel.status?.(ctx);
  return tab(
    active,
    {
      'data-panel': panel.id,
      onClick: () => {
        state.panelTab = panel.id;
        store.set('panelTab', panel.id);
        app.renderPanel();
      },
    },
    typeof panel.title === 'function' ? (panel.title() ?? panel.id) : panel.title,
    count === undefined || count === 0 || count === '' ? null : badge(String(count)),
    status === undefined ? null : dot(PLAY_TONES[status]),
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
    panelBody.replaceChildren(errorBox(String(error)));
  }
}
