/** Addons panel below the canvas: one tab per registered panel, and the active panel's view. */
import { jsx, render } from '#preact';
import { errorBox } from '#ui';

import type { App } from './app';
import { applyLayout } from './layout';
import { PanelTabs } from './panelTabs';
import { visiblePanels } from './registry';
import { state } from './state';
import { panelBody, panelTabs } from './ui';

export function renderPanel(app: App): void {
  const ctx = app.context();
  const panels = visiblePanels(ctx);
  const active = panels.find((p) => p.id === state.panelTab) ?? panels[0];
  render(jsx(PanelTabs, { app, panels, active }), panelTabs);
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
