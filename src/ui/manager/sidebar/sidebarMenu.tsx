/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * The menu next to the brand, as Storybook's: the settings pages, the layout toggles, moving
 * between stories, and addon shortcuts registered with `showInMenu`.
 */
import { type ComponentProps, Fragment } from '#preact';
import { LanguageIcon, PaletteIcon, SettingsIcon } from '#ui/icons';
import { MenuBody, MenuItem, MenuSeparator, Tool } from '#ui/jsx';

import { t } from '../../common/i18n';
import type { App } from '../app';
import { Icon } from '../icon';
import { isNarrow } from '../narrow';
import { toggleLargePanel } from '../panels/panelResizer';
import { isPanelLarge } from '../panels/panelSize';
import { getConfig, registry } from '../registry';
import { actions } from '../settings/keyboard';
import { openSettings } from '../settings/settings';
import { keysLabel, shortcutLabel, type ShortcutAction } from '../settings/shortcuts';
import { state } from '../state';
import { closeNarrowSidebar } from './narrowSidebar';
import { isNavWide, toggleWideNav } from './sidebarResizer';

import s from './sidebarMenu.module.css';

type Item = {
  title: string;
  run: () => void;
  keys?: string | undefined;
  checked?: boolean | undefined;
  icon?: ComponentProps<typeof MenuItem>['icon'];
  /** What it does shows in the sidebar, so a narrow window keeps that open. */
  inSidebar?: boolean;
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
    .filter((a) => a.showInMenu === true)
    .map((a) => ({ title: a.label, run: a.run, keys: shortcuts ? keysLabel(a.keys) : undefined }));
  return [
    [
      { title: t('About soroe'), run: run.aboutPage },
      ...(shortcuts ? [item(t('Keyboard shortcuts'), 'shortcutsPage')] : []),
      {
        title: t('Language'),
        icon: <LanguageIcon />,
        run: () => openSettings(app, 'language'),
      },
      { title: t('Theme'), icon: <PaletteIcon />, run: () => openSettings(app, 'theme') },
    ],
    [
      item(t('Show sidebar'), 'toggleNav', state.sidebarOpen),
      item(t('Show toolbar'), 'toolbar', state.toolbarOpen),
      item(t('Show addons panel'), 'togglePanel', state.panelOpen),
      // A narrow window gives the sidebar its width
      ...(isNarrow()
        ? []
        : [{ title: t('Wide sidebar'), run: () => toggleWideNav(app), checked: isNavWide() }]),
      {
        title: t('Large addons panel'),
        run: () => toggleLargePanel(app),
        checked: isPanelLarge(),
      },
      item(t('Previous component or page'), 'prevComponent'),
      item(t('Next component or page'), 'nextComponent'),
      item(t('Previous story'), 'prevStory'),
      item(t('Next story'), 'nextStory'),
      { ...item(t('Collapse all'), 'collapseAll'), inSidebar: true },
    ],
    addons,
  ];
}

type SidebarMenuProps = { app: App; open: boolean; setOpen: (open: boolean) => void };

/** The button and the menu it opens. */
export function SidebarMenu({ app, open, setOpen }: SidebarMenuProps) {
  const groups = open ? items(app).filter((group) => group.length > 0) : [];
  return (
    <>
      <Tool
        title={t('Settings')}
        aria-label={t('Settings')}
        aria-haspopup="menu"
        aria-expanded={open ? 'true' : 'false'}
        onClick={() => setOpen(!open)}
      >
        <Icon name={SettingsIcon} size="l" />
      </Tool>
      <MenuBody className={s['sidebar-menu']} hidden={!open}>
        {groups.map((group, i) => (
          <Fragment key={group[0]?.title}>
            {i > 0 ? <MenuSeparator /> : null}
            {group.map(({ run, inSidebar = false, ...item }) => (
              <MenuItem
                key={item.title}
                {...item}
                onClick={() => {
                  setOpen(false);
                  run();
                  if (!inSidebar) closeNarrowSidebar(app);
                }}
              />
            ))}
          </Fragment>
        ))}
      </MenuBody>
    </>
  );
}
