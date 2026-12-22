/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * Built-in panels (Controls, Actions, Interactions, Accessibility with @soroe/addon-a11y, Code) and toolbar tools
 * (zoom, backgrounds, grid, outline, viewport). As in Storybook, they are part of the core;
 * addons use the public `addons.add()` on top of the same registry.
 */
import { errorBox, h } from '#ui';
import { ToolButton, ToolSeparator } from '#ui/jsx';

import { isRecord } from '../../guards';
import { t } from '../i18n';
import { listenToA11yHighlight, syncA11yHighlight } from './a11yHighlight';
import type { App } from './app';
import { keepWhileTyping, renderControls } from './controls';
import { BackgroundTools, OutlineTool, ViewportTools, VisionTool } from './essentialTools';
import { setZoom } from './layout';
import { toggleOutline } from './outline';
import { A11yPanel } from './panelA11y';
import { ActionsPanel, CodePanel, InteractionsPanel } from './panelViews';
import { addPanel, addShortcut, addTool, type ManagerContext } from './registry';
import { syncSaveBar } from './saveStory';
import { feature, state } from './state';

import s from './saveStory.module.css';

function controlsView(app: App, el: HTMLElement): Element | null {
  if (state.error !== undefined && Object.keys(state.argTypes).length === 0)
    return errorBox(state.error.message);
  // Keep the focused input while typing
  const kept = el.querySelector<HTMLElement>(`.${s['controls-view']}`);
  if (kept !== null && keepWhileTyping(el.querySelector('table[data-rows]'), state)) {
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
  const view = h('div', { class: s['controls-view'] }, table);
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
      badge: (ctx) => Object.values(ctx.argTypes).filter((at) => at.table?.disable !== true).length,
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
      render: () => <ActionsPanel app={app} />,
    });
  }
  if (feature('interactions')) {
    addPanel({
      id: 'interactions',
      title: t('Interactions'),
      order: 30,
      badge: () => state.play?.steps.length ?? 0,
      status: () => (state.play?.status === 'paused' ? 'running' : state.play?.status),
      render: () => <InteractionsPanel app={app} />,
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
      render: () => {
        syncA11yHighlight();
        return <A11yPanel app={app} />;
      },
    });
  }
  addPanel({
    id: 'code',
    title: t('Code'),
    order: 50,
    // As in Storybook 11: shown unless `parameters.docs.codePanel` is false
    match: ({ parameters }) =>
      !(isRecord(parameters['docs']) && parameters['docs']['codePanel'] === false),
    render: () => <CodePanel />,
  });
}

function registerTools(app: App): void {
  addTool({
    id: 'zoom',
    order: 10,
    match: isStory,
    render: () => (
      <>
        <ToolButton icon="zoomIn" label={t('Zoom in')} onClick={() => setZoom(state.zoom * 1.25)} />
        <ToolButton
          icon="zoomOut"
          label={t('Zoom out')}
          onClick={() => setZoom(state.zoom / 1.25)}
        />
        <ToolButton icon="zoomReset" label={t('Reset zoom')} onClick={() => setZoom(1)} />
        <ToolSeparator />
      </>
    ),
  });
  // As in Storybook, the grid belongs to the backgrounds feature.
  if (feature('backgrounds'))
    addTool({ id: 'storybook/background', order: 20, render: () => <BackgroundTools app={app} /> });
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
      render: () => <OutlineTool app={app} />,
    });
  }
  if (feature('viewport'))
    addTool({
      id: 'storybook/viewport',
      order: 50,
      match: isStory,
      render: () => <ViewportTools app={app} />,
    });
  // As in Storybook, the vision simulator belongs to the a11y addon.
  if (feature('a11y'))
    addTool({
      id: 'storybook/a11y/vision',
      order: 60,
      match: isStory,
      render: () => <VisionTool app={app} />,
    });
}

/** Core panels and tools; `features: { controls: false, … }` in the config leaves one out. */
export function registerEssentials(app: App): void {
  registerPanels(app);
  registerTools(app);
}
