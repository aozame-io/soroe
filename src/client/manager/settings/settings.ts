/**
 * The settings pages, as Storybook's: `?path=/settings/about` and `?path=/settings/shortcuts`, and
 * `?path=/settings/language` and `?path=/settings/theme`, shown instead of the canvas and the panel (./settingsPage.tsx).
 */
import { jsx } from '#preact';

import { t } from '../../i18n';
import type { App } from '../app';
import { revealSidebar, shownParts } from '../layout';
import { getConfig } from '../registry';
import { focusTree } from '../sidebar/treeKeys';
import { state } from '../state';
import { iframe } from '../ui';
import { syncUrl } from '../url';
import { addPage, renderPage, showPage } from './pages';
import { SettingsPage, type SettingsTab } from './settingsPage';

const settingsTabs = (): { id: SettingsTab; title: string }[] => [
  { id: 'about', title: t('About') },
  { id: 'shortcuts', title: t('Keyboard shortcuts') },
  { id: 'language', title: t('Language') },
  { id: 'theme', title: t('Theme') },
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

/** Draws the page again when a value it shows may have changed: it shows the globals and the theme. */
export function refreshSettings(): void {
  if (isSettings(state.page)) renderPage();
}

/** Back to the story that was shown before. */
export function closeSettings(app: App): void {
  if (!isSettings(state.page)) return;
  if (state.selectedId === undefined) {
    state.page = undefined;
    renderPage();
    syncUrl(false);
  } else app.select(state.selectedId);
  // The page is gone, and the focus with it
  if (document.activeElement === document.body && !(shownParts().sidebar && focusTree()))
    iframe.focus();
}

export function registerSettings(app: App): void {
  settingsTabs().forEach(({ id: tab, title }) => {
    addPage('settings', { url: `/settings/${tab}`, title }, () =>
      jsx(SettingsPage, {
        app,
        tab,
        tabs: settingsTabs().filter(({ id }) => id !== 'shortcuts' || shortcutsOn()),
        onSelect: (id) => openSettings(app, id),
        onShowSidebar: () => revealSidebar(app),
        onClose: () => closeSettings(app),
      }),
    );
  });
}
