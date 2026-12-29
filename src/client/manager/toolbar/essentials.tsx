/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { ResetIcon, ZoomInIcon, ZoomOutIcon } from '#ui/icons';
import { ToolButton } from '#ui/jsx';

/**
 * Built-in panels (Controls, Actions, Interactions, Accessibility with @soroe/addon-a11y, Code) and toolbar tools
 * (zoom, backgrounds, grid, outline, viewport). As in Storybook, they are part of the core;
 * addons use the public `addons.add()` on top of the same registry.
 */
import { hasValueControl } from '../../../csf/argTypes';
import { isRecord } from '../../../guards';
import { t } from '../../i18n';
import type { App } from '../app';
import { listenToA11yHighlight, syncA11yHighlight } from '../canvas/a11yHighlight';
import { onGridList, resizeGrid } from '../canvas/grid';
import { toggleOutline } from '../canvas/outline';
import { setZoom } from '../layout';
import { actionCalls } from '../panels/actionCalls';
import { isEdited } from '../panels/codeEdits';
import { CodePanel } from '../panels/codePanel';
import { ControlsPanel } from '../panels/controlsPanel';
import { A11yPanel } from '../panels/panelA11y';
import { ActionsPanel, InteractionsPanel } from '../panels/panelViews';
import { addPanel, addShortcut, addTool } from '../registry';
import { keepLabels } from '../sidebar/sidebarLabels';
import { feature, state } from '../state';
import { onGrid } from '../storyOnly';
import { BackgroundTools, OutlineTool, ViewportTools, VisionTool } from './essentialTools';

function registerPanels(app: App): void {
  if (feature('controls')) {
    addPanel({
      id: 'controls',
      title: t('Controls'),
      order: 10,
      paramKey: 'controls',
      // As in Storybook: the rows that have a control (not actions, events or disabled rows)
      badge: (ctx) =>
        Object.values(ctx.argTypes).filter(
          (at) => hasValueControl(at) && at.table?.disable !== true,
        ).length,
      render: () => <ControlsPanel app={app} />,
    });
  }
  if (feature('actions')) {
    addPanel({
      id: 'actions',
      title: t('Actions'),
      order: 20,
      paramKey: 'actions',
      badge: actionCalls,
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
    badge: () => (isEdited() ? t('Edited') : undefined),
    render: () => <CodePanel app={app} />,
  });
}

function registerTools(app: App): void {
  addTool({
    id: 'zoom',
    order: 10,
    render: () => (
      <>
        <ToolButton
          icon={<ZoomInIcon />}
          label={t('Zoom in')}
          disabled={onGridList()}
          onClick={() => (onGrid() ? resizeGrid(1) : setZoom(state.zoom * 1.25))}
        />
        <ToolButton
          icon={<ZoomOutIcon />}
          label={t('Zoom out')}
          disabled={onGridList()}
          onClick={() => (onGrid() ? resizeGrid(-1) : setZoom(state.zoom / 1.25))}
        />
        <ToolButton
          icon={<ResetIcon />}
          label={t('Reset zoom')}
          disabled={onGridList()}
          onClick={() => (onGrid() ? resizeGrid(0) : setZoom(1))}
        />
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
      render: () => <ViewportTools app={app} />,
    });
  // As in Storybook, the vision simulator belongs to the a11y addon.
  if (feature('a11y'))
    addTool({
      id: 'storybook/a11y/vision',
      order: 60,
      render: () => <VisionTool app={app} />,
    });
}

/** Core panels and tools; `features: { controls: false, … }` in the config leaves one out. */
export function registerEssentials(app: App): void {
  registerPanels(app);
  registerTools(app);
  keepLabels(app);
}
