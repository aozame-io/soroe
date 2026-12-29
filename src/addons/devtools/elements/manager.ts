/** The Elements panel in the manager: where it opens, what it was told, and the sign of the changes. */
import { jsx, render } from '#preact';
import { drawing, h, tool } from '#ui';
import { pencil } from '#ui/drawings';

import { t } from '../../../client/i18n';
import { icon } from '../../../client/icons';
import { state } from '../../../client/manager/state';
import { withoutStory } from '../../../client/manager/storyOnly';
import { copy } from '../../../client/manager/ui';
import { STORY_CHANGED } from '../../../coreEvents';
import { addons, type API, types } from '../../../manager';
import {
  ACT,
  ADDON_ID,
  type ElementsAction,
  type ElementsView,
  HTML,
  INSPECT_GLOBAL,
  PARAM_KEY,
  VIEW,
  WATCH,
} from '../shared';
import { diffText } from './diff';
import { Panel, type PanelProps, type PanelState } from './panel';

import s from './elements.module.css';

const PANEL_ID = `${ADDON_ID}/elements`;
const NOTHING: ElementsView = { watched: false, pinned: false, nodes: [], expanded: [], edits: [] };
const PENCIL_ICON = drawing(pencil);

/** Where the panel was before Inspect moved it to the right. */
type Before = { tab: string | undefined; open: boolean; position: 'bottom' | 'right' };

/** Opens the panel on the right with Inspect, and puts everything back after it. */
function createPlace(api: API): (inspecting: boolean) => void {
  let before: Before | undefined;
  /** The reader moved it down while Inspect was on: it stays there from then on. */
  let staysDown = false;
  return (inspecting) => {
    if (inspecting) {
      before ??= {
        tab: api.getSelectedPanel(),
        open: api.getIsPanelShown(),
        position: state.panelPosition,
      };
      if (!staysDown) api.togglePanelPosition('right');
      api.togglePanel(true);
      api.setSelectedPanel(PANEL_ID);
      return;
    }
    if (before === undefined) return;
    const { tab, open, position } = before;
    before = undefined;
    if (position === 'bottom' && state.panelPosition === 'bottom') staysDown = true;
    api.togglePanelPosition(position);
    // Someone who went on to another tab is reading that
    if (api.getSelectedPanel() !== PANEL_ID) return;
    if (tab !== undefined) api.setSelectedPanel(tab);
    api.togglePanel(open);
  };
}

export type ElementsPanel = {
  /** Inspect was turned on or off by hand. */
  onInspect: (on: boolean) => void;
};

export function registerElements(api: API, setInspect: (on: boolean) => void): ElementsPanel {
  const place = createPlace(api);
  const now: PanelState = { view: NOTHING, showsDiff: false, editor: undefined, follows: false };
  let host: HTMLElement | undefined;
  let told: boolean | undefined;

  const isShown = (): boolean =>
    api.getIsPanelShown() && api.getSelectedPanel() === PANEL_ID && !withoutStory();
  /** The canvas only follows the pointer and reads the page for a panel that shows it. */
  const tellWatch = (): void => {
    const on = isShown();
    if (on === told) return;
    told = on;
    api.emit(WATCH, on);
  };
  const act = (action: ElementsAction): void => {
    api.emit(ACT, action);
  };
  const isInspecting = (): boolean => api.getGlobals()[INSPECT_GLOBAL] === true;

  const draw = (): void => {
    if (host === undefined) return;
    const props: PanelProps = {
      ...now,
      follows: isInspecting() && !now.view.pinned,
      act,
      showDiff,
      copyDiff: () => void copy(diffText(now.view.edits), t('Changes copied')),
      pick: () => {
        now.editor = undefined;
        act({ type: 'release' });
        if (!isInspecting()) setInspect(true);
        draw();
      },
      closeEditor: () => {
        now.editor = undefined;
        draw();
      },
    };
    render(jsx(Panel, props), host);
  };
  function showDiff(on: boolean): void {
    now.showsDiff = on;
    draw();
  }

  api.on(VIEW, (view: ElementsView) => {
    const count = now.view.edits.length;
    if (view.selected?.node !== now.view.selected?.node && now.editor?.node !== view.selected?.node)
      now.editor = undefined;
    now.view = view;
    if (view.edits.length === 0) now.showsDiff = false;
    if (view.watched !== isShown()) told = undefined;
    // The tab and the toolbar say how many there are
    if (view.edits.length === count) tellWatch();
    else api.refresh();
    draw();
  });
  api.on(HTML, (node: string, html: string) => {
    now.editor = { node, html };
    now.showsDiff = false;
    draw();
  });
  api.on(STORY_CHANGED, () => {
    now.editor = undefined;
    now.view = { ...NOTHING, edits: now.view.edits };
    draw();
  });

  addons.add(`${ADDON_ID}/edits`, {
    type: types.TOOL,
    title: 'Edits',
    render: () => {
      tellWatch();
      const n = now.view.edits.length;
      if (n === 0) return null;
      const label = t('Editing: {n} changes. Show them.', { n });
      return tool(
        {
          'aria-label': label,
          title: label,
          class: s['edits'],
          active: true,
          onClick: () => {
            if (withoutStory()) return;
            if (!isShown()) {
              api.togglePanel(true);
              api.setSelectedPanel(PANEL_ID);
            }
            showDiff(true);
          },
        },
        icon(PENCIL_ICON),
        `${t('Editing')} ${String(n)}`,
      );
    },
  });
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: () => {
      const n = now.view.edits.length;
      return n === 0 ? t('Elements') : `${t('Elements')} (${String(n)})`;
    },
    match: ({ viewMode }) => viewMode === 'story',
    paramKey: PARAM_KEY,
    render: () => {
      host ??= h('div', { style: 'height: 100%' });
      queueMicrotask(tellWatch);
      draw();
      return host;
    },
  });
  return { onInspect: place };
}
