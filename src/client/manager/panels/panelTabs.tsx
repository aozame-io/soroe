/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The tabs of the addons panel: one per registered panel, with its count and status. */
import { Badge, Dot, Tab } from '#ui/jsx';

import type { App } from '../app';
import { letPartsGo } from '../canvas/steadyParts';
import { Shown } from '../canvas/view';
import type { PanelSpec } from '../registry';
import { state, store } from '../state';
import { PANEL_BODY_ID, tabId } from '../ui';
import { PLAY_TONES } from './playTones';

type PanelTabsProps = { app: App; panels: PanelSpec[]; active: PanelSpec | undefined };

export function PanelTabs({ app, panels, active }: PanelTabsProps) {
  const ctx = app.context();
  return panels.map((panel) => {
    const count = panel.badge?.(ctx);
    const status = panel.status?.(ctx);
    const title = typeof panel.title === 'function' ? panel.title() : panel.title;
    return (
      <Tab
        key={panel.id}
        selected={panel === active}
        data-panel={panel.id}
        id={tabId(panel.id)}
        aria-controls={PANEL_BODY_ID}
        onClick={() => {
          letPartsGo();
          state.panelTab = panel.id;
          store.set('panelTab', panel.id);
          app.renderPanel();
        }}
      >
        <Shown content={title ?? panel.id} />
        {count === undefined || count === 0 || count === '' ? null : <Badge>{count}</Badge>}
        {status === undefined ? null : <Dot tone={PLAY_TONES[status]} />}
      </Tab>
    );
  });
}
