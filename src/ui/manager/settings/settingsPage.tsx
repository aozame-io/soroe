/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { CloseIcon, FileTextIcon, PanelLeftIcon } from '#ui/icons';
import { ButtonLink, Tabs, Tool } from '#ui/jsx';

import { LOGO_MARK } from '../../../shared/options/logo';
import { t } from '../../common/i18n';
/** What the settings pages show: a bar with tabs and a close button, and the page of the tab. */
import type { App } from '../app';
import { Icon } from '../icon';
import { config } from '../state';
import { showSidebarLabel } from '../ui';
import { LanguagePage } from './languagePage';
import { ShortcutsPage } from './shortcutsPage';
import { ThemePage } from './themePage';

import shell from '../shell.module.css';
import side from '../sidebar/sidebar.module.css';
import s from './settings.module.css';

export type SettingsTab = 'about' | 'shortcuts' | 'language' | 'theme';

function About() {
  return (
    <div class={s['about']}>
      <h1 class={s['about-title']}>
        {/* oxlint-disable-next-line react/no-danger -- 自前の決まった絵（options/logo.ts）で、外から来る文字は入らない */}
        <span class={side['logo-mark']} dangerouslySetInnerHTML={{ __html: LOGO_MARK }} />
        soroe
      </h1>
      <p>{t('You are on soroe {version}.', { version: config.version })}</p>
      <p>
        <ButtonLink href="https://aozame-io.github.io/soroe/" target="_blank" rel="noreferrer">
          <Icon name={FileTextIcon} />
          {t('Documentation')}
        </ButtonLink>
      </p>
    </div>
  );
}

const PAGES = { about: About, shortcuts: ShortcutsPage, language: LanguagePage, theme: ThemePage };

type SettingsPageProps = {
  app: App;
  tab: SettingsTab;
  tabs: { id: SettingsTab; title: string }[];
  onSelect: (tab: SettingsTab) => void;
  onShowSidebar: () => void;
  onClose: () => void;
};

export function SettingsPage({
  app,
  tab,
  tabs,
  onSelect,
  onShowSidebar,
  onClose,
}: SettingsPageProps) {
  const Page = PAGES[tab];
  return (
    <div class={s['settings']} data-page="settings">
      <div class={s['settings-bar']}>
        {/* The canvas's toolbar is not on this page */}
        <Tool
          className={shell['sidebar-tool']}
          title={showSidebarLabel()}
          aria-label={showSidebarLabel()}
          onClick={onShowSidebar}
        >
          <Icon name={PanelLeftIcon} size="l" />
        </Tool>
        <Tabs
          label={t('Settings')}
          items={tabs}
          selected={tab}
          onSelect={onSelect}
          className={s['settings-tabs']}
        />
        <Tool
          title={t('Close settings page')}
          aria-label={t('Close settings page')}
          onClick={onClose}
        >
          <Icon name={CloseIcon} size="l" />
        </Tool>
      </div>
      <div key={tab} class={s['settings-body']} role="tabpanel">
        <Page app={app} />
      </div>
    </div>
  );
}
