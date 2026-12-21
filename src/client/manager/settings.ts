/**
 * The settings pages, as Storybook's: `?path=/settings/about` and `?path=/settings/shortcuts`, with
 * tabs and a close button, shown instead of the canvas and the panel.
 */
import type { App } from './app';
import { h, icon } from './dom';
import { addPage, renderPage, showPage } from './pages';
import { getConfig } from './registry';
import { renderShortcutsPage } from './shortcutsPage';
import { config, state } from './state';
import { syncUrl } from './url';

export type SettingsTab = 'about' | 'shortcuts';

const TABS: { id: SettingsTab; title: string }[] = [
  { id: 'about', title: 'About' },
  { id: 'shortcuts', title: 'Keyboard shortcuts' },
];

const shortcutsOn = (): boolean => getConfig().enableShortcuts !== false;

export function isSettings(path: string | undefined): boolean {
  return path?.startsWith('/settings/') === true;
}

export function openSettings(app: App, tab: SettingsTab): void {
  if (tab === 'shortcuts' && !shortcutsOn()) return;
  showPage(app, `/settings/${tab}`);
  syncUrl(false);
}

/** Back to the story that was shown before. */
export function closeSettings(app: App): void {
  if (!isSettings(state.page)) return;
  if (state.selectedId === undefined) {
    state.page = undefined;
    renderPage();
    syncUrl(false);
  } else app.select(state.selectedId);
}

function about(): Node {
  return h(
    'div',
    { class: 'soroe-about' },
    h('h1', { class: 'soroe-about-title' }, h('span', { class: 'soroe-logo-mark' }, '◆'), 'soroe'),
    h('p', null, `You are on soroe ${config.version}.`),
    h(
      'p',
      null,
      h(
        'a',
        {
          class: 'soroe-btn',
          href: 'https://www.npmjs.com/package/soroe',
          target: '_blank',
          rel: 'noreferrer',
        },
        icon('docs', 14),
        'Documentation',
      ),
    ),
  );
}

function view(app: App, tab: SettingsTab): Node {
  const tabs = TABS.filter((t) => t.id !== 'shortcuts' || shortcutsOn());
  return h(
    'div',
    { class: 'soroe-settings' },
    h(
      'div',
      { class: 'soroe-settings-bar' },
      h(
        'div',
        { class: 'soroe-tabs', role: 'tablist' },
        tabs.map((t) =>
          h(
            'button',
            {
              class: `soroe-tab ${t.id === tab ? 'is-active' : ''}`,
              role: 'tab',
              'aria-selected': String(t.id === tab),
              onClick: () => openSettings(app, t.id),
            },
            t.title,
          ),
        ),
      ),
      h(
        'button',
        {
          class: 'soroe-tool',
          title: 'Close settings page',
          'aria-label': 'Close settings page',
          onClick: () => closeSettings(app),
        },
        icon('close'),
      ),
    ),
    h(
      'div',
      { class: 'soroe-settings-body', role: 'tabpanel' },
      tab === 'about' ? about() : renderShortcutsPage(),
    ),
  );
}

export function registerSettings(app: App): void {
  for (const t of TABS) addPage('settings', `/settings/${t.id}`, t.title, () => view(app, t.id));
}
