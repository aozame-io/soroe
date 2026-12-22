/**
 * What the settings pages offer for the previewed components: the languages and themes the project
 * has declared, in Storybook's ways. The `locale` / `theme` toolbar menus of `globalTypes`, the i18n
 * addons' `locales`, and what addons add with `addThemeSetting()`.
 */
import { displayName, LOCALE_CHANGED, LOCALE_GLOBAL } from '../../addons/i18n/shared';
import { THEME_GLOBAL } from '../../addons/themes/shared';
import type { Globals, GlobalType } from '../../types';
import { t } from '../i18n';
import type { App } from './app';
import { choiceToRestore, keepChoice, sameValue } from './componentChoices';
import { type ComponentSetting, registry } from './registry';
import { state } from './state';
import { currentApi } from './storybookApi';

/** The entries of a global's toolbar menu. */
export const toolbarItems = (type: GlobalType | undefined): { value: unknown; title: string }[] =>
  (type?.toolbar?.items ?? []).map((it) =>
    typeof it === 'string' ? { value: it, title: it } : it,
  );

/** The entries for a global: its toolbar menu, else the i18n addon's locales. */
function itemsOf(name: string): { value: unknown; title: string }[] {
  if (Object.hasOwn(state.globalTypes, name)) return toolbarItems(state.globalTypes[name]);
  return name === LOCALE_GLOBAL
    ? Object.entries(state.locales).map(([value, title]) => ({ value, title }))
    : [];
}

function settingOf(app: App, name: string, label: string, description: string): ComponentSetting {
  const items = itemsOf(name);
  return {
    label,
    description,
    options: items.map(({ value, title }, i) => ({
      // By its place: the value itself can be anything, not only a string
      value: String(i),
      title,
      // The name of a language in that language, for screen readers
      lang:
        name === LOCALE_GLOBAL && typeof value === 'string' && displayName(value) === title
          ? value
          : undefined,
    })),
    value: String(items.findIndex(({ value }) => sameValue(value, state.globals[name]))),
    choose: (key) => {
      const item = items[Number(key)];
      if (item === undefined) return;
      keepChoice(name, item.value);
      app.setGlobals({ [name]: item.value });
      if (name === LOCALE_GLOBAL) currentApi()?.emit(LOCALE_CHANGED, item.value);
    },
  };
}

const offered = (settings: ComponentSetting[]): ComponentSetting[] =>
  settings.filter(({ options }) => options.length > 1);

export const languageSettings = (app: App): ComponentSetting[] =>
  offered([
    settingOf(
      app,
      LOCALE_GLOBAL,
      t('Language of the components'),
      t('The catalog UI is not affected. Stories that set their own language keep it.'),
    ),
  ]);

export const themeSettings = (app: App): ComponentSetting[] =>
  offered([
    settingOf(
      app,
      THEME_GLOBAL,
      t('Theme of the components'),
      t('The catalog UI is not affected. Stories that set their own theme keep it.'),
    ),
    ...[...registry().themeSettings.values()].flatMap((read) => read() ?? []),
  ]).toSorted((a, b) => (a.order ?? 100) - (b.order ?? 100));

/** The choices kept from the last visit, for a preview that has just said what it offers. */
export const keptGlobals = (): Globals =>
  Object.fromEntries(
    [LOCALE_GLOBAL, THEME_GLOBAL].flatMap((name) => {
      const values = itemsOf(name).map(({ value }) => value);
      return Object.entries(choiceToRestore(name, values));
    }),
  );
