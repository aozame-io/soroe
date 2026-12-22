/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** What the settings pages show: a bar with tabs and a close button, and the page of the tab. */
import { useEffect, useRef } from '#preact';
import { ButtonLink, Choice, Choices, Icon, Muted, Tabs, Tool } from '#ui/jsx';

import { isLocale, LANGUAGES, t } from '../i18n';
import { automaticLocale } from './locale';
import { ShortcutsPage } from './shortcutsPage';
import { config, store } from './state';
import { showSidebarLabel } from './ui';

import s from './settings.module.css';
import shell from './shell.module.css';
import side from './sidebar.module.css';

export type SettingsTab = 'about' | 'shortcuts' | 'language';

function About() {
  return (
    <div class={s['about']}>
      <h1 class={s['about-title']}>
        <span class={side['logo-mark']}>◆</span>
        soroe
      </h1>
      <p>{t('You are on soroe {version}.', { version: config.version })}</p>
      <p>
        <ButtonLink href="https://www.npmjs.com/package/soroe">
          <Icon name="docs" />
          {t('Documentation')}
        </ButtonLink>
      </p>
    </div>
  );
}

/** The language of the UI. The page is loaded again: every part of it was drawn in the old one. */
function LanguagePage() {
  const stored = store.get('locale');
  const chosen = isLocale(stored) ? stored : '';
  const options = [
    ['', t('Automatic ({language})', { language: LANGUAGES[automaticLocale()] })],
    ...Object.entries(LANGUAGES),
  ] as const;
  return (
    <div class={s['language']}>
      <h1>{t('Language')}</h1>
      <p>
        <Muted>{t('The language of the catalog UI. Stories are not affected.')}</Muted>
      </p>
      <Choices role="radiogroup" label={t('Language')}>
        {options.map(([value, title]) => (
          <Choice
            key={value}
            type="radio"
            name="soroe-locale"
            lang={value === '' ? undefined : value}
            value={value}
            checked={value === chosen}
            onChange={() => {
              store.set('locale', isLocale(value) ? value : null);
              location.reload();
            }}
          >
            {title}
          </Choice>
        ))}
      </Choices>
    </div>
  );
}

const PAGES = { about: About, shortcuts: ShortcutsPage, language: LanguagePage };

type SettingsPageProps = {
  tab: SettingsTab;
  tabs: { id: SettingsTab; title: string }[];
  onSelect: (tab: SettingsTab) => void;
  onShowSidebar: () => void;
  onClose: () => void;
};

export function SettingsPage({ tab, tabs, onSelect, onShowSidebar, onClose }: SettingsPageProps) {
  const Page = PAGES[tab];
  const barRef = useRef<HTMLDivElement>(null);
  // The row of tabs scrolls in a narrow window
  useEffect(() => {
    barRef.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [tab]);
  return (
    <div class={s['settings']} data-page="settings">
      <div ref={barRef} class={s['settings-bar']}>
        {/* The canvas's toolbar is not on this page */}
        <Tool
          className={shell['sidebar-tool']}
          title={showSidebarLabel()}
          aria-label={showSidebarLabel()}
          onClick={onShowSidebar}
        >
          <Icon name="sidebar" size="l" />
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
          <Icon name="close" size="l" />
        </Tool>
      </div>
      <div key={tab} class={s['settings-body']} role="tabpanel">
        <Page />
      </div>
    </div>
  );
}
