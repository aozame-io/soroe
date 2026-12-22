/**
 * The menu next to the brand, as Storybook's: the settings pages, the layout toggles, moving
 * between stories, and addon shortcuts registered with `showInMenu`.
 */
import { t } from '../i18n';
import type { App } from './app';
import { h, icon } from './dom';
import { actions } from './keyboard';
import { getConfig, registry } from './registry';
import { openSettings } from './settings';
import { keysLabel, shortcutLabel, type ShortcutAction } from './shortcuts';
import { state } from './state';
import { sidebarHead } from './ui';

type Item = {
  title: string;
  run: () => void;
  keys?: string | undefined;
  checked?: boolean | undefined;
};

function items(app: App): Item[][] {
  const run = actions(app);
  const shortcuts = getConfig().enableShortcuts !== false;
  const item = (title: string, action: ShortcutAction, checked?: boolean): Item => ({
    title,
    run: run[action],
    keys: shortcuts ? shortcutLabel(action) : undefined,
    checked,
  });
  const addons = [...registry().shortcuts.values()]
    .filter((s) => s.showInMenu === true)
    .map((s) => ({ title: s.label, run: s.run, keys: shortcuts ? keysLabel(s.keys) : undefined }));
  return [
    [
      { title: t('About soroe'), run: run.aboutPage },
      ...(shortcuts ? [item(t('Keyboard shortcuts'), 'shortcutsPage')] : []),
      { title: t('Language'), run: () => openSettings(app, 'language') },
    ],
    [
      item(t('Show sidebar'), 'toggleNav', state.sidebarOpen),
      item(t('Show toolbar'), 'toolbar', state.toolbarOpen),
      item(t('Show addons panel'), 'togglePanel', state.panelOpen),
      item(t('Previous component or page'), 'prevComponent'),
      item(t('Next component or page'), 'nextComponent'),
      item(t('Previous story'), 'prevStory'),
      item(t('Next story'), 'nextStory'),
      item(t('Collapse all'), 'collapseAll'),
    ],
    addons,
  ];
}

function menuItem(it: Item, close: () => void): HTMLElement {
  return h(
    'button',
    {
      class: 'soroe-menu-item soroe-menu-action',
      role: it.checked === undefined ? 'menuitem' : 'menuitemcheckbox',
      'aria-checked': it.checked === undefined ? null : String(it.checked),
      onClick: () => {
        close();
        it.run();
      },
    },
    h('span', { class: 'soroe-menu-check' }, it.checked === true ? icon('check', 16) : null),
    h('span', { class: 'soroe-menu-title' }, it.title),
    it.keys === undefined ? null : h('kbd', null, it.keys),
  );
}

export function installSidebarMenu(app: App): void {
  const body = h('div', {
    class: 'soroe-menu-body soroe-sidebar-menu',
    role: 'menu',
    hidden: true,
  });
  const toggle = h(
    'button',
    {
      class: 'soroe-tool',
      title: t('Settings'),
      'aria-label': t('Settings'),
      'aria-haspopup': 'menu',
      'aria-expanded': 'false',
    },
    icon('cog'),
  );
  const close = (): void => {
    body.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  };
  const open = (): void => {
    const nodes: HTMLElement[] = [];
    for (const group of items(app).filter((g) => g.length > 0)) {
      if (nodes.length > 0) nodes.push(h('hr', { class: 'soroe-menu-sep' }));
      for (const it of group) nodes.push(menuItem(it, close));
    }
    body.replaceChildren(...nodes);
    body.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
  };
  const wrap = h('div', { class: 'soroe-menu' }, toggle, body);
  toggle.addEventListener('click', () => {
    if (toggle.getAttribute('aria-expanded') === 'true') close();
    else open();
  });
  document.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Node && !wrap.contains(e.target)) close();
  });
  sidebarHead.append(wrap);
}
