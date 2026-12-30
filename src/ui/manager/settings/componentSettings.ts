/**
 * What the settings pages offer for the previewed components: the languages and themes the project
 * has declared, in Storybook's ways. The `locale` / `theme` toolbar menus of `globalTypes`, the i18n
 * addons' `locales`, and what addons add with `addThemeSetting()`.
 */
import type { Globals, GlobalType } from '../../../shared/types';
import { displayName, LOCALE_CHANGED, LOCALE_GLOBAL } from '../../addons/i18n/shared';
import { THEME_GLOBAL } from '../../addons/themes/shared';
import { t } from '../../common/i18n';
import type { App } from '../app';
import {
  followsBrowser,
  forgetChoice,
  hasChoice,
  keepChoice,
  keptChoice,
  sameValue,
} from '../componentChoices';
import { type ComponentSetting, registry } from '../registry';
import { state } from '../state';
import { currentApi } from '../storybookApi';
import { closestLocale } from './closestLocale';

const LANGUAGE_GLOBALS = new Set([LOCALE_GLOBAL, 'lang', 'language']);
/** Whether a global chooses a language, by its name. The toolbar shows an icon for it instead of its value. */
export const isLanguageGlobal = (name: string): boolean => LANGUAGE_GLOBALS.has(name.toLowerCase());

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

/** The components' language for this browser: the closest one, else the project's own. */
function automaticLocale(): unknown {
  const offered = itemsOf(LOCALE_GLOBAL)
    .map(({ value }) => value)
    .filter((value): value is string => typeof value === 'string');
  return closestLocale(navigator.languages, offered) ?? state.initialGlobals[LOCALE_GLOBAL];
}

const AUTOMATIC = 'automatic';

/** Adds "Automatic" to the languages, where the browser decides until the user does. */
function withAutomatic(app: App, setting: ComponentSetting): ComponentSetting {
  if (!followsBrowser(LOCALE_GLOBAL)) return setting;
  const locale = automaticLocale();
  const found = itemsOf(LOCALE_GLOBAL).find(({ value }) => sameValue(value, locale));
  const title = t('Automatic ({language})', { language: found?.title ?? String(locale) });
  const isAutomatic = !hasChoice(LOCALE_GLOBAL) && sameValue(state.globals[LOCALE_GLOBAL], locale);
  return {
    ...setting,
    options: [{ value: AUTOMATIC, title }, ...setting.options],
    value: isAutomatic ? AUTOMATIC : setting.value,
    choose: (key) => {
      if (key !== AUTOMATIC) {
        setting.choose(key);
        return;
      }
      forgetChoice(LOCALE_GLOBAL);
      setGlobal(app, LOCALE_GLOBAL, locale);
    },
  };
}

function setGlobal(app: App, name: string, value: unknown): void {
  app.setGlobals({ [name]: value });
  if (name === LOCALE_GLOBAL) currentApi()?.emit(LOCALE_CHANGED, value);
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
      setGlobal(app, name, item.value);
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
  ]).map((setting) => withAutomatic(app, setting));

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

/**
 * What a preview that has just said what it offers starts with: the choices kept from the last visit,
 * and the browser's language where the project asks for it. Globals in `set` (the link's, or those in
 * use when the canvas is loaded again) stay.
 */
export function startingGlobals(set: Globals): Globals {
  const names = [LOCALE_GLOBAL, THEME_GLOBAL].filter((name) => !Object.hasOwn(set, name));
  return Object.fromEntries(
    names.flatMap((name) => {
      const values = itemsOf(name).map(({ value }) => value);
      const automatic = followsBrowser(name) ? { [name]: automaticLocale() } : {};
      return Object.entries({ ...automatic, ...keptChoice(name, values) });
    }),
  );
}
