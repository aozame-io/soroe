/**
 * The settings pages, as Storybook's: `?path=/settings/about` and `?path=/settings/shortcuts`, and
 * `?path=/settings/language`, with tabs and a close button, shown instead of the canvas and the panel.
 */
import { buttonLink, choice, choices, h, icon, muted, tabs, tool } from '#ui';

import { isLocale, LANGUAGES, t } from '../i18n';
import type { App } from './app';
import { revealSidebar } from './layout';
import { automaticLocale } from './locale';
import { addPage, renderPage, showPage } from './pages';
import { getConfig } from './registry';
import { renderShortcutsPage } from './shortcutsPage';
import { config, state, store } from './state';
import { showSidebarLabel } from './ui';
import { syncUrl } from './url';

import s from './settings.module.css';
import shell from './shell.module.css';
import side from './sidebar.module.css';

export type SettingsTab = 'about' | 'shortcuts' | 'language';

const allTabs = (): { id: SettingsTab; title: string }[] => [
  { id: 'about', title: t('About') },
  { id: 'shortcuts', title: t('Keyboard shortcuts') },
  { id: 'language', title: t('Language') },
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
    { class: s['about'] },
    h('h1', { class: s['about-title'] }, h('span', { class: side['logo-mark'] }, '◆'), 'soroe'),
    h('p', null, t('You are on soroe {version}.', { version: config.version })),
    h(
      'p',
      null,
      buttonLink({ href: 'https://www.npmjs.com/package/soroe' }, icon('docs'), t('Documentation')),
    ),
  );
}

/** The language of the UI. The page is loaded again: every part of it was drawn in the old one. */
function language(): Node {
  const chosen = store.get('locale');
  const option = (value: string, title: string): HTMLElement =>
    choice({
      type: 'radio',
      name: 'soroe-locale',
      label: title,
      lang: isLocale(value) ? value : undefined,
      value,
      checked: value === (isLocale(chosen) ? chosen : ''),
      onChange: () => {
        store.set('locale', isLocale(value) ? value : null);
        location.reload();
      },
    });
  return h(
    'div',
    { class: s['language'] },
    h('h1', null, t('Language')),
    h('p', null, muted(t('The language of the catalog UI. Stories are not affected.'))),
    choices(
      { role: 'radiogroup', label: t('Language') },
      option('', t('Automatic ({language})', { language: LANGUAGES[automaticLocale()] })),
      Object.entries(LANGUAGES).map(([value, title]) => option(value, title)),
    ),
  );
}

const PAGES: Record<SettingsTab, () => Node> = { about, shortcuts: renderShortcutsPage, language };

function view(app: App, tab: SettingsTab): Node {
  const items = allTabs().filter(({ id }) => id !== 'shortcuts' || shortcutsOn());
  return h(
    'div',
    { class: s['settings'], 'data-page': 'settings' },
    h(
      'div',
      { class: s['settings-bar'] },
      // The canvas's toolbar is not on this page
      tool(
        {
          class: shell['sidebar-tool'],
          title: showSidebarLabel(),
          'aria-label': showSidebarLabel(),
          onClick: () => revealSidebar(app),
        },
        icon('sidebar', 'l'),
      ),
      tabs({
        label: t('Settings'),
        items,
        selected: tab,
        onSelect: (id) => openSettings(app, id),
        class: s['settings-tabs'],
      }),
      tool(
        {
          title: t('Close settings page'),
          'aria-label': t('Close settings page'),
          onClick: () => closeSettings(app),
        },
        icon('close', 'l'),
      ),
    ),
    h('div', { class: s['settings-body'], role: 'tabpanel' }, PAGES[tab]()),
  );
}

export function registerSettings(app: App): void {
  for (const { id, title } of allTabs())
    addPage('settings', `/settings/${id}`, title, () => view(app, id));
}
