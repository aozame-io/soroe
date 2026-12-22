/**
 * Built-in panels (Controls, Actions, Interactions, Accessibility with @soroe/addon-a11y, Code) and toolbar tools
 * (zoom, backgrounds, grid, outline, viewport). As in Storybook, they are part of the core;
 * addons use the public `addons.add()` on top of the same registry.
 */
import { isRecord } from '../../guards';
import { t } from '../i18n';
import { listenToA11yHighlight } from './a11yHighlight';
import type { App } from './app';
import { isChanged, renderControls, visibleRows } from './controls';
import { h } from './dom';
import {
  backgroundTools,
  outlineTool,
  toggleOutline,
  viewportTools,
  visionTool,
} from './essentialTools';
import { setZoom } from './layout';
import { a11yView } from './panelA11y';
import { actionsView, codeView, interactionsView } from './panelViews';
import { addPanel, addShortcut, addTool, type ManagerContext } from './registry';
import { syncSaveBar } from './saveStory';
import { feature, state } from './state';
import { panelBody } from './ui';
import { toolButton } from './widgets';

/** While the user is typing in a control, only refresh the "changed" markers instead of re-rendering. */
function markChanged(): void {
  for (const tr of panelBody.querySelectorAll('tbody tr')) {
    const key = tr.querySelector('.soroe-col-name span')?.textContent ?? '';
    if (key !== '')
      tr.classList.toggle('is-changed', isChanged(state.args[key], state.initialArgs[key]));
  }
}

function controlsView(app: App, el: HTMLElement): Element | null {
  if (state.error !== undefined && Object.keys(state.argTypes).length === 0)
    return h('pre', { class: 'soroe-error' }, state.error.message);
  // Keep the focused input while typing, unless an `if` condition changed which rows are shown.
  const rows = visibleRows(state)
    .map(([k]) => k)
    .join(',');
  const shown = el.querySelector<HTMLElement>('.soroe-controls');
  const { activeElement: focused } = document;
  // A button (reset, swatch) changes the inputs from outside, so they are drawn again.
  const editing =
    shown?.contains(focused) === true &&
    !(focused instanceof HTMLButtonElement) &&
    shown.dataset['rows'] === rows;
  const kept = el.querySelector<HTMLElement>('.soroe-controls-view');
  if (editing && kept !== null) {
    markChanged();
    syncSaveBar(app, kept);
    return kept;
  }
  const table = renderControls({
    options: state.parameters['controls'],
    args: state.args,
    initialArgs: state.initialArgs,
    argTypes: state.argTypes,
    globals: state.globals,
    onChange: (patch) => {
      Object.assign(state.args, patch);
      app.post({ type: 'updateArgs', args: patch });
    },
    onReset: (keys) =>
      app.post(keys === undefined ? { type: 'resetArgs' } : { type: 'resetArgs', keys }),
  });
  const view = h('div', { class: 'soroe-controls-view' }, table);
  syncSaveBar(app, view);
  return view;
}

const isStory = (ctx: ManagerContext): boolean => ctx.viewMode !== 'docs';

function registerPanels(app: App): void {
  if (feature('controls')) {
    addPanel({
      id: 'controls',
      title: t('Controls'),
      order: 10,
      paramKey: 'controls',
      badge: (ctx) => Object.keys(ctx.argTypes).length,
      render: (_ctx, el) => controlsView(app, el),
    });
  }
  if (feature('actions')) {
    addPanel({
      id: 'actions',
      title: t('Actions'),
      order: 20,
      paramKey: 'actions',
      badge: () => state.actions.length,
      render: () => actionsView(app),
    });
  }
  if (feature('interactions')) {
    addPanel({
      id: 'interactions',
      title: t('Interactions'),
      order: 30,
      badge: () => state.play?.steps.length ?? 0,
      status: () => (state.play?.status === 'paused' ? 'running' : state.play?.status),
      render: () => interactionsView(app),
    });
  }
  // With @soroe/addon-a11y only (the config turns the feature off without it)
  if (feature('a11y')) {
    listenToA11yHighlight(app);
    addPanel({
      id: 'a11y',
      title: t('Accessibility'),
      order: 40,
      badge: () => state.a11y?.violations.length ?? 0,
      render: () => a11yView(app),
    });
  }
  addPanel({
    id: 'code',
    title: t('Code'),
    order: 50,
    // As in Storybook 11: shown unless `parameters.docs.codePanel` is false
    match: ({ parameters }) =>
      !(isRecord(parameters['docs']) && parameters['docs']['codePanel'] === false),
    render: () => codeView(),
  });
}

function registerTools(app: App): void {
  addTool({
    id: 'zoom',
    order: 10,
    match: isStory,
    render: () => [
      toolButton('zoomIn', t('Zoom in'), () => setZoom(state.zoom * 1.25)),
      toolButton('zoomOut', t('Zoom out'), () => setZoom(state.zoom / 1.25)),
      toolButton('zoomReset', t('Reset zoom'), () => setZoom(1)),
      h('span', { class: 'soroe-sep' }),
    ],
  });
  // As in Storybook, the grid belongs to the backgrounds feature.
  if (feature('backgrounds'))
    addTool({ id: 'storybook/background', order: 20, render: () => backgroundTools(app) });
  if (feature('outline')) {
    addShortcut({
      id: 'storybook/outline-outline',
      label: t('Toggle Outline'),
      keys: ['alt', 'O'],
      run: () => {
        toggleOutline(app);
      },
    });
    addTool({
      id: 'storybook/outline',
      order: 40,
      render: () => outlineTool(app, `${t('Apply outlines to the preview')} [alt O]`),
    });
  }
  if (feature('viewport'))
    addTool({
      id: 'storybook/viewport',
      order: 50,
      match: isStory,
      render: () => viewportTools(app),
    });
  // As in Storybook, the vision simulator belongs to the a11y addon.
  if (feature('a11y'))
    addTool({
      id: 'storybook/a11y/vision',
      order: 60,
      match: isStory,
      render: () => visionTool(app),
    });
}

/** Core panels and tools; `features: { controls: false, … }` in the config leaves one out. */
export function registerEssentials(app: App): void {
  registerPanels(app);
  registerTools(app);
}
