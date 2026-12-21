/**
 * Built-in panels (Controls, Actions, Interactions, Accessibility, Code) and toolbar tools
 * (zoom, backgrounds, grid, outline, viewport). As in Storybook, they are part of the core;
 * addons use the public `addons.add()` on top of the same registry.
 */
import type { App } from './app';
import { isChanged, renderControls, visibleRows } from './controls';
import { h } from './dom';
import { setViewport, setZoom } from './layout';
import { a11yView } from './panelA11y';
import { actionsView, codeView, interactionsView } from './panelViews';
import { addPanel, addShortcut, addTool, type ManagerContext } from './registry';
import { backgroundsOf, feature, globalOf, LOCKED, state, VIEWPORTS } from './state';
import { panelBody } from './ui';
import { toolButton, toolSelect } from './widgets';

/** While the user is typing in a control, only refresh the "changed" markers instead of re-rendering. */
function markChanged(): void {
  for (const tr of panelBody.querySelectorAll('tbody tr')) {
    const key = tr.querySelector('.wc-col-name span')?.textContent ?? '';
    if (key !== '')
      tr.classList.toggle('is-changed', isChanged(state.args[key], state.initialArgs[key]));
  }
}

function controlsView(app: App, el: HTMLElement): Element | null {
  if (state.error !== undefined && Object.keys(state.argTypes).length === 0)
    return h('pre', { class: 'wc-error' }, state.error.message);
  // Keep the focused input while typing, unless an `if` condition changed which rows are shown.
  const rows = visibleRows(state)
    .map(([k]) => k)
    .join(',');
  const editing =
    el.contains(document.activeElement) &&
    el.querySelector<HTMLElement>('.wc-controls')?.dataset['rows'] === rows;
  if (editing) {
    markChanged();
    return el.firstElementChild;
  }
  return renderControls({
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
}

const isStory = (ctx: ManagerContext): boolean => ctx.viewMode !== 'docs';

function backgroundTool(app: App): HTMLElement {
  const bgs = backgroundsOf(state.parameters);
  const { value: current, locked } = globalOf('backgrounds');
  const swatch =
    bgs.find((b) => b.name === current)?.value ??
    (typeof current === 'string' ? current : 'transparent');
  return toolSelect({
    label: locked ? LOCKED : 'Background',
    disabled: locked,
    prefix: h('span', { class: 'wc-swatch-dot', style: `background:${swatch}` }),
    items: [
      { value: '', title: 'Background' },
      ...bgs.map((b) => ({ value: b.name, title: b.name })),
    ],
    value: typeof current === 'string' ? current : '',
    onChange: (v) => {
      app.setGlobals({ backgrounds: v === '' ? undefined : v });
    },
  });
}

function toggleGlobal(app: App, key: 'grid' | 'outline', title: string): HTMLElement {
  const { value, locked } = globalOf(key);
  const on = value === true;
  return toolButton(key, locked ? LOCKED : title, () => app.setGlobals({ [key]: !on }), on, locked);
}

function viewportTools(app: App): (HTMLElement | null)[] {
  const select = toolSelect({
    label: 'Viewport',
    items: Object.entries(VIEWPORTS).map(([k, v]) => ({
      value: k,
      title: v.size === undefined ? v.name : `${v.name} ${v.size.w}×${v.size.h}`,
    })),
    value: state.viewport,
    onChange: (v) => {
      setViewport(app, v);
    },
  });
  const rotate =
    state.viewport === 'responsive'
      ? null
      : toolButton(
          'rotate',
          'Rotate viewport',
          () => setViewport(app, state.viewport, !state.rotated),
          state.rotated,
        );
  return [select, rotate];
}

function registerPanels(app: App): void {
  if (feature('controls')) {
    addPanel({
      id: 'controls',
      title: 'Controls',
      order: 10,
      badge: (ctx) => Object.keys(ctx.argTypes).length,
      render: (_ctx, el) => controlsView(app, el),
    });
  }
  if (feature('actions')) {
    addPanel({
      id: 'actions',
      title: 'Actions',
      order: 20,
      badge: () => state.actions.length,
      render: () => actionsView(app),
    });
  }
  if (feature('interactions')) {
    addPanel({
      id: 'interactions',
      title: 'Interactions',
      order: 30,
      badge: () => state.play?.steps.length ?? 0,
      status: () => state.play?.status,
      render: () => interactionsView(app),
    });
  }
  addPanel({
    id: 'a11y',
    title: 'Accessibility',
    order: 40,
    badge: () => state.a11y?.violations.length ?? 0,
    render: () => a11yView(app),
  });
  addPanel({ id: 'code', title: 'Code', order: 50, render: () => codeView() });
}

function registerTools(app: App): void {
  addTool({
    id: 'zoom',
    order: 10,
    match: isStory,
    render: () => [
      toolButton('zoomIn', 'Zoom in', () => setZoom(state.zoom * 1.25)),
      toolButton('zoomOut', 'Zoom out', () => setZoom(state.zoom / 1.25)),
      toolButton('zoomReset', 'Reset zoom', () => setZoom(1)),
      h('span', { class: 'wc-sep' }),
    ],
  });
  // As in Storybook, the grid belongs to the backgrounds feature.
  if (feature('backgrounds')) {
    addTool({ id: 'storybook/background', order: 20, render: () => backgroundTool(app) });
    addTool({
      id: 'storybook/background/grid',
      order: 30,
      render: () => toggleGlobal(app, 'grid', 'Toggle grid'),
    });
  }
  if (feature('outline')) {
    addShortcut({
      id: 'storybook/outline-outline',
      label: 'Toggle Outline',
      keys: ['alt', 'O'],
      run: () => {
        if (!globalOf('outline').locked)
          app.setGlobals({ outline: globalOf('outline').value !== true });
      },
    });
    addTool({
      id: 'storybook/outline',
      order: 40,
      render: () => toggleGlobal(app, 'outline', 'Apply outlines to the preview [alt O]'),
    });
  }
  if (feature('viewport'))
    addTool({
      id: 'storybook/viewport',
      order: 50,
      match: isStory,
      render: () => viewportTools(app),
    });
}

/** Core panels and tools; `features: { controls: false, … }` in the config leaves one out. */
export function registerEssentials(app: App): void {
  registerPanels(app);
  registerTools(app);
}
