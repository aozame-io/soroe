/**
 * The settings pages, as Storybook's: `?path=/settings/about` and `?path=/settings/shortcuts`, and
 * `?path=/settings/language`, with tabs and a close button, shown instead of the canvas and the panel.
 */
import { isLocale, LANGUAGES, t } from '../i18n';
import type { App } from './app';
import { h, icon } from './dom';
import { revealSidebar } from './layout';
import { automaticLocale } from './locale';
import { addPage, renderPage, showPage } from './pages';
import { getConfig } from './registry';
import { renderShortcutsPage } from './shortcutsPage';
import { config, state, store } from './state';
import { showSidebarLabel } from './ui';
import { syncUrl } from './url';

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
    { class: 'soroe-about' },
    h('h1', { class: 'soroe-about-title' }, h('span', { class: 'soroe-logo-mark' }, '◆'), 'soroe'),
    h('p', null, t('You are on soroe {version}.', { version: config.version })),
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
        icon('docs', 16),
        t('Documentation'),
      ),
    ),
  );
}

/** The language of the UI. The page is loaded again: every part of it was drawn in the old one. */
function language(): Node {
  const chosen = store.get('locale');
  const option = (value: string, title: string): HTMLElement =>
    h(
      'label',
      { class: 'soroe-option', lang: isLocale(value) ? value : null },
      h('input', {
        type: 'radio',
        name: 'soroe-locale',
        value,
        checked: value === (isLocale(chosen) ? chosen : ''),
        onChange: () => {
          store.set('locale', isLocale(value) ? value : null);
          location.reload();
        },
      }),
      h('span', null, title),
    );
  return h(
    'div',
    { class: 'soroe-language' },
    h('h1', null, t('Language')),
    h(
      'p',
      { class: 'soroe-muted' },
      t('The language of the catalog UI. Stories are not affected.'),
    ),
    h(
      'div',
      { class: 'soroe-options', role: 'radiogroup', 'aria-label': t('Language') },
      option('', t('Automatic ({language})', { language: LANGUAGES[automaticLocale()] })),
      Object.entries(LANGUAGES).map(([value, title]) => option(value, title)),
    ),
  );
}

const PAGES: Record<SettingsTab, () => Node> = { about, shortcuts: renderShortcutsPage, language };

function view(app: App, tab: SettingsTab): Node {
  const tabs = allTabs().filter(({ id }) => id !== 'shortcuts' || shortcutsOn());
  return h(
    'div',
    { class: 'soroe-settings' },
    h(
      'div',
      { class: 'soroe-settings-bar' },
      // The canvas's toolbar is not on this page
      h(
        'button',
        {
          class: 'soroe-tool soroe-settings-sidebar',
          title: showSidebarLabel(),
          'aria-label': showSidebarLabel(),
          onClick: () => revealSidebar(app),
        },
        icon('sidebar'),
      ),
      h(
        'div',
        { class: 'soroe-tabs', role: 'tablist' },
        tabs.map(({ id, title }) =>
          h(
            'button',
            {
              class: `soroe-tab ${id === tab ? 'is-active' : ''}`,
              role: 'tab',
              'aria-selected': String(id === tab),
              onClick: () => openSettings(app, id),
            },
            title,
          ),
        ),
      ),
      h(
        'button',
        {
          class: 'soroe-tool',
          title: t('Close settings page'),
          'aria-label': t('Close settings page'),
          onClick: () => closeSettings(app),
        },
        icon('close'),
      ),
    ),
    h('div', { class: 'soroe-settings-body', role: 'tabpanel' }, PAGES[tab]()),
  );
}

export function registerSettings(app: App): void {
  for (const { id, title } of allTabs())
    addPage('settings', `/settings/${id}`, title, () => view(app, id));
}
