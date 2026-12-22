import type { GlobalType } from '../../types';
import { t } from '../i18n';
/** Toolbar above the canvas: core buttons around the tools registered by essentials and addons. */
import type { App } from './app';
import { h, valueOf } from './dom';
import { toggleFullscreen, togglePanel, toggleSidebar } from './layout';
import { openSelectedInEditor, selectedFile } from './openInEditor';
import { renderPanelTools } from './panelTools';
import { getConfig, visibleTools, type ManagerContext } from './registry';
import { shortcutLabel } from './shortcuts';
import { feature, globalOf, state } from './state';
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
    {
      class: 'soroe-select',
      title: locked ? t('Set by this story (globals)') : (g.description ?? key),
    },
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
  return visibleTools(ctx, area).flatMap((tool) => {
    try {
      const out = tool.render(ctx);
      return Array.isArray(out) ? out : [out];
    } catch (error) {
      console.error(`[soroe] tool "${tool.id}" failed to render`, error);
      return [];
    }
  });
}

/** A core toolbar button, unless `setConfig({ toolbar: { <id>: { hidden: true } } })` hides it. */
function core(id: string, item: Item): Item {
  return getConfig().toolbar?.[id]?.hidden === true ? null : item;
}

export function renderToolbar(app: App): void {
  const ctx = app.context();
  const story = state.viewMode !== 'docs';
  const items: Item[] = [
    core(
      'sidebar',
      toolButton(
        'sidebar',
        `${t('Toggle sidebar')} [${shortcutLabel('toggleNav')}]`,
        () => toggleSidebar(app),
        state.sidebarOpen && !state.fullscreen,
      ),
    ),
    core('sidebar', toolSeparator()),
    ...tools(ctx, 'start'),
    ...(feature('toolbars')
      ? Object.entries(state.globalTypes).map(([key, g]) => globalPicker(app, key, g))
      : []),
    h('span', { class: 'soroe-spacer' }),
    story && state.renderMs !== undefined
      ? core(
          'renderTime',
          h('span', { class: 'soroe-badge', title: t('Render time') }, `${state.renderMs} ms`),
        )
      : null,
    ...tools(ctx, 'end'),
    core(
      'remount',
      toolButton('reload', `${t('Remount component')} [${shortcutLabel('remount')}]`, () =>
        app.post({ type: 'rerun' }),
      ),
    ),
    core(
      'fullscreen',
      toolButton(
        'expand',
        `${t('Go full screen')} [${shortcutLabel('fullScreen')}]`,
        () => toggleFullscreen(app),
        state.fullscreen,
      ),
    ),
    core(
      'eject',
      toolButton('external', t('Open canvas in new tab'), () => {
        globalThis.open(iframeUrl(), '_blank');
      }),
    ),
    core(
      'copy',
      toolButton('link', t('Copy link'), () => void copy(location.href, t('Link copied'))),
    ),
    selectedFile() === undefined
      ? null
      : core(
          'open-in-editor',
          toolButton(
            'editor',
            `${t('Open in editor')} [${shortcutLabel('openInEditor')}]`,
            openSelectedInEditor,
          ),
        ),
    story
      ? core(
          'addons',
          toolButton(
            'panel',
            `${t('Toggle addons panel')} [${shortcutLabel('togglePanel')}]`,
            () => togglePanel(app),
            state.panelOpen,
          ),
        )
      : null,
  ];
  toolbar.replaceChildren(...items.filter((x) => x !== null));
  renderPanelTools(app);
}
