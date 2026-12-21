import type { GlobalType } from '../../types';
/** Toolbar above the canvas: core buttons around the tools registered by essentials and addons. */
import type { App } from './app';
import { h, valueOf } from './dom';
import { toggleFullscreen, togglePanel, toggleSidebar } from './layout';
import { visibleTools, type ManagerContext } from './registry';
import { feature, globalOf, LOCKED, state } from './state';
import { copy, toolbar } from './ui';
import { iframeUrl } from './url';
import { toolButton, toolSeparator } from './widgets';

type Item = Node | null;

function globalPicker(app: App, key: string, g: GlobalType): Item {
  const tb = g.toolbar;
  if (tb === undefined) return null;
  const prefix = tb.title === undefined ? '' : `${tb.title}: `;
  const { value: current, locked } = globalOf(key);
  return h(
    'label',
    { class: 'wc-select', title: locked ? LOCKED : (g.description ?? key) },
    h(
      'select',
      {
        'aria-label': tb.title ?? key,
        disabled: locked,
        onChange: (e) => {
          const value: unknown = JSON.parse(valueOf(e));
          app.setGlobals({ [key]: value });
        },
      },
      tb.items.map((it) => {
        const item = typeof it === 'string' ? { value: it, title: it } : it;
        const selected = Object.is(current, item.value);
        return h(
          'option',
          { value: JSON.stringify(item.value), selected },
          `${prefix}${item.title}`,
        );
      }),
    ),
  );
}

function tools(ctx: ManagerContext, area: 'start' | 'end'): Item[] {
  return visibleTools(ctx, area).flatMap((t) => {
    try {
      const out = t.render(ctx);
      return Array.isArray(out) ? out : [out];
    } catch (error) {
      console.error(`[web-catalog] tool "${t.id}" failed to render`, error);
      return [];
    }
  });
}

export function renderToolbar(app: App): void {
  const ctx = app.context();
  const story = state.viewMode !== 'docs';
  const items: Item[] = [
    toolButton('sidebar', 'Toggle sidebar [S]', () => toggleSidebar(app), state.sidebarOpen),
    toolSeparator(),
    ...tools(ctx, 'start'),
    ...(feature('toolbars')
      ? Object.entries(state.globalTypes).map(([key, g]) => globalPicker(app, key, g))
      : []),
    h('span', { class: 'wc-spacer' }),
    story && state.renderMs !== undefined
      ? h('span', { class: 'wc-badge', title: 'Render time' }, `${state.renderMs} ms`)
      : null,
    ...tools(ctx, 'end'),
    toolButton('reload', 'Remount story', () => app.post({ type: 'rerun' })),
    toolButton('expand', 'Fullscreen [F]', () => toggleFullscreen(app), state.fullscreen),
    toolButton('external', 'Open canvas in new tab', () => {
      globalThis.open(iframeUrl(), '_blank');
    }),
    toolButton('link', 'Copy link', () => void copy(location.href, 'Link copied')),
    story
      ? toolButton('panel', 'Toggle addons panel [A]', () => togglePanel(app), state.panelOpen)
      : null,
  ];
  toolbar.replaceChildren(...items.filter((x) => x !== null));
}
