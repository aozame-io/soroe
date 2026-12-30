/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/** The Theme settings: light or dark for the UI, and apart from it, the themes of the components. */
import { t } from '../../common/i18n';
import type { App } from '../app';
import { docsUrl } from '../docsUrl';
import { applyTheme } from '../layout';
import { store } from '../store';
import { themeSettings } from './componentSettings';
import { NothingDeclared, SettingChoice } from './settingChoice';
import {
  automaticMode,
  chooseMode,
  chosenMode,
  isColorMode,
  isLightShade,
  lightShade,
} from './uiMode';

import s from './settings.module.css';

export function ThemePage({ app }: { app: App }) {
  const components = themeSettings(app);
  const automatic = t(automaticMode() === 'dark' ? 'Dark' : 'Light');
  return (
    <div class={s['choices-page']}>
      <h1>{t('Theme')}</h1>
      <SettingChoice
        name="soroe-theme"
        label={t('Theme of the catalog UI')}
        description={t('Your components have a setting of their own.')}
        options={[
          { value: '', title: t('Automatic ({mode})', { mode: automatic }) },
          { value: 'light', title: t('Light') },
          { value: 'dark', title: t('Dark') },
        ]}
        value={chosenMode() ?? ''}
        choose={(value) => {
          chooseMode(isColorMode(value) ? value : undefined);
          applyTheme(app);
          app.renderToolbar();
        }}
      />
      <SettingChoice
        name="soroe-light-shade"
        label={t('Light background')}
        description={t('For the light theme, and behind your components in the dark theme too.')}
        options={[
          { value: 'off-white', title: t('Off-white') },
          { value: 'white', title: t('White') },
        ]}
        value={lightShade()}
        choose={(value) => {
          if (isLightShade(value)) store.set('lightShade', value);
          applyTheme(app);
        }}
      />
      {components.map((setting, i) => (
        <SettingChoice
          key={setting.label}
          {...setting}
          name={`soroe-component-theme-${String(i)}`}
        />
      ))}
      {components.length === 0 ? (
        <NothingDeclared
          label={t('Theme of the components')}
          description={t('This project has not declared any themes for its components.')}
          href={docsUrl('essentials/themes')}
          link={t('How to declare themes')}
        />
      ) : null}
    </div>
  );
}
