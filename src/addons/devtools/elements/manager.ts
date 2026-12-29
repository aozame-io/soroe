/** The Elements panel in the manager: when it opens, what it was told, and the sign of the changes. */
import { jsx, render } from '#preact';
import { drawing, h, tool } from '#ui';
import { history } from '#ui/drawings';

import { t } from '../../../client/i18n';
import { icon } from '../../../client/icons';
import { withoutStory } from '../../../client/manager/storyOnly';
import { copy } from '../../../client/manager/ui';
import {
  STORY_ARGS_UPDATED,
  STORY_CHANGED,
  STORY_PREPARED,
  STORY_RENDERED,
} from '../../../coreEvents';
import { addons, type API, types } from '../../../manager';
import {
  ACT,
  ADDON_ID,
  type Change,
  type ElementsAction,
  type ElementsView,
  HTML,
  INSPECT_GLOBAL,
  PARAM_KEY,
  TIP,
  type TipDelay,
  VIEW,
  WATCH,
} from '../shared';
import { argEdits } from './argEdits';
import { diffText } from './diff';
import { keep, readKept } from './kept';
import { Panel, type PanelProps, type PanelState } from './panel';

const PANEL_ID = `${ADDON_ID}/elements`;
const NOTHING: ElementsView = { watched: false, pinned: false, nodes: [], expanded: [], edits: [] };
/** Not the pencil: that is for drawing on the canvas, in the same toolbar. */
const CHANGES_ICON = drawing(history);

/** What the panel showed before Inspect. */
type Before = { tab: string | undefined; open: boolean };

/** Opens the panel with Inspect, and puts everything back after it. Where the panel is, the reader decides. */
function createPlace(api: API): (inspecting: boolean) => void {
  let before: Before | undefined;
  return (inspecting) => {
    if (inspecting) {
      before ??= { tab: api.getSelectedPanel(), open: api.getIsPanelShown() };
      api.togglePanel(true);
      api.setSelectedPanel(PANEL_ID);
      return;
    }
    if (before === undefined) return;
    const { tab, open } = before;
    before = undefined;
    // Someone who went on to another tab is reading that
    if (api.getSelectedPanel() !== PANEL_ID) return;
    if (tab !== undefined) api.setSelectedPanel(tab);
    // One that was closed by hand stays closed
    if (!open) api.togglePanel(false);
  };
}

export type ElementsPanel = {
  /** Inspect was turned on or off by hand. */
  onInspect: (on: boolean) => void;
};

/** `setInspect` leaves the panel as it is. */
export function registerElements(api: API, setInspect: (on: boolean) => void): ElementsPanel {
  const place = createPlace(api);
  const now: Omit<PanelState, 'changes'> = {
    view: NOTHING,
    showsDiff: false,
    editor: undefined,
    follows: false,
    ...readKept(),
  };
  let host: HTMLElement | undefined;
  let told: boolean | undefined;
  /** How many changes the tab and the toolbar say. */
  let counted = 0;
  const changes = (): Change[] => [...argEdits(api), ...now.view.edits];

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
  const tellTip = (): void => {
    const delay: TipDelay = now.tip === 'off' ? 'off' : Number(now.tip);
    api.emit(TIP, delay);
  };
  const isInspecting = (): boolean => api.getGlobals()[INSPECT_GLOBAL] === true;

  const draw = (): void => {
    if (host === undefined) return;
    const props: PanelProps = {
      ...now,
      changes: changes(),
      follows: isInspecting() && !now.view.pinned,
      act,
      showDiff,
      copyDiff: () => void copy(diffText(changes()), t('Changes copied')),
      undo: (change) => {
        if (change.kind === 'arg') api.resetStoryArgs(undefined, [change.name]);
        else act({ type: 'undo', edit: change.id });
      },
      clear: () => {
        act({ type: 'clear' });
        if (argEdits(api).length > 0) api.resetStoryArgs(undefined);
      },
      inspect: (on) => {
        now.editor = undefined;
        if (on) act({ type: 'release' });
        if (isInspecting() !== on) setInspect(on);
        draw();
      },
      setTip: (tip) => {
        now.tip = tip;
        keep({ ...now, panes: [...now.panes] });
        tellTip();
        draw();
      },
      setPanes: (panes) => {
        now.panes = panes;
        keep({ ...now, panes: [...now.panes] });
        draw();
      },
      setLayout: (layout) => {
        now.layout = layout;
        keep({ ...now, panes: [...now.panes] });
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

  /** The tab and the toolbar are only drawn anew for another number. */
  const recount = (): void => {
    const n = changes().length;
    if (n === 0) now.showsDiff = false;
    if (n === counted) tellWatch();
    else api.refresh();
    counted = n;
    draw();
  };

  api.on(VIEW, (view: ElementsView) => {
    if (view.selected?.node !== now.view.selected?.node && now.editor?.node !== view.selected?.node)
      now.editor = undefined;
    now.view = view;
    if (view.watched !== isShown()) told = undefined;
    recount();
  });
  api.on(STORY_PREPARED, recount);
  api.on(STORY_ARGS_UPDATED, recount);
  api.on(HTML, (node: string, html: string) => {
    now.editor = { node, html };
    now.showsDiff = false;
    now.panes = [...now.panes.filter((pane) => pane !== 'html'), 'html'];
    draw();
  });
  // A canvas that was loaded anew does not know
  api.on(STORY_RENDERED, tellTip);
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
      const n = changes().length;
      if (n === 0) return null;
      const label = t('Editing: {n} changes. Show them.', { n });
      return tool(
        {
          'aria-label': label,
          title: label,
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
        icon(CHANGES_ICON),
      );
    },
  });
  addons.add(PANEL_ID, {
    type: types.PANEL,
    title: () => {
      const n = changes().length;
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
