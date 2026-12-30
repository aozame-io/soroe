/** Addons panel below the canvas: one tab per registered panel, and the active panel's view. */
import { jsx, render } from '#preact';
import { errorBox } from '#ui';

import type { App } from '../app';
import { arePartsHeld } from '../canvas/steadyParts';
import { applyLayout } from '../layout';
import { visiblePanels } from '../registry';
import { RefPanel } from '../sidebar/refPanel';
import { refEntryOf } from '../sidebar/refs';
import { slot } from '../slot';
import { state } from '../state';
import { panelBody, panelTabs, tabId } from '../ui';
import { PanelTabs } from './panelTabs';

const body = slot(panelBody);

export function renderPanel(app: App): void {
  if (arePartsHeld()) return;
  const ctx = app.context();
  const panels = visiblePanels(ctx);
  const active = panels.find((p) => p.id === state.panelTab) ?? panels[0];
  render(jsx(PanelTabs, { app, panels, active }), panelTabs);
  state.activePanel = active?.id;
  applyLayout(app);
  const ref = refEntryOf(state.selectedId);
  // The body is the tab panel of the selected tab, while it shows that tab's content
  const tabbed = ref === undefined && active !== undefined;
  if (tabbed) {
    panelBody.setAttribute('role', 'tabpanel');
    panelBody.setAttribute('aria-labelledby', tabId(active.id));
  } else {
    panelBody.removeAttribute('role');
    panelBody.removeAttribute('aria-labelledby');
  }
  if (ref !== undefined) {
    body.show(jsx(RefPanel, { entry: ref }));
    return;
  }
  if (active === undefined) {
    body.clear();
    delete panelBody.dataset['panel'];
    return;
  }
  // A panel only gets to keep its previous DOM when it drew it.
  if (panelBody.dataset['panel'] !== active.id) {
    body.clear();
    panelBody.dataset['panel'] = active.id;
    panelBody.scrollTop = 0;
  }
  try {
    body.show(active.render(ctx, panelBody));
  } catch (error) {
    console.error(`[soroe] panel "${active.id}" failed to render`, error);
    body.show(errorBox({}, String(error)));
  }
}
