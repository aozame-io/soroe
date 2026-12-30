/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The Language settings: of the UI, and apart from it, of the previewed components. */
import { isLocale, LANGUAGES, t } from '../../common/i18n';
import type { App } from '../app';
import { docsUrl } from '../docsUrl';
import { store } from '../state';
import { languageSettings } from './componentSettings';
import { automaticLocale } from './locale';
import { NothingDeclared, SettingChoice } from './settingChoice';

import s from './settings.module.css';

/** The page is loaded again when the UI's language changes: every part of it was drawn in the old one. */
export function LanguagePage({ app }: { app: App }) {
  const stored = store.get('locale');
  const components = languageSettings(app);
  return (
    <div class={s['choices-page']}>
      <h1>{t('Language')}</h1>
      <SettingChoice
        name="soroe-locale"
        label={t('Language of the catalog UI')}
        description={t('Your components are not affected.')}
        options={[
          {
            value: '',
            title: t('Automatic ({language})', { language: LANGUAGES[automaticLocale()] }),
          },
          ...Object.entries(LANGUAGES).map(([value, title]) => ({ value, title, lang: value })),
        ]}
        value={isLocale(stored) ? stored : ''}
        choose={(value) => {
          store.set('locale', isLocale(value) ? value : null);
          location.reload();
        }}
      />
      {components.map((setting) => (
        <SettingChoice key={setting.label} {...setting} name="soroe-component-locale" />
      ))}
      {components.length === 0 ? (
        <NothingDeclared
          label={t('Language of the components')}
          description={t('This project has not declared any languages for its components.')}
          href={docsUrl('addons/bundled/i18n')}
          link={t('How to declare languages')}
        />
      ) : null}
    </div>
  );
}
