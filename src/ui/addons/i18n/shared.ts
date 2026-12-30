/**
 * i18n addon, shared part. A project declares its locales once and gets a "Locale" toolbar menu,
 * `globals.locale` in every story, and `<html lang dir>` kept in sync in the preview.
 *
 * Two ways to declare them (the second matches the common Storybook i18n addons):
 * - `parameters.i18n = { locales: { en: 'English', ja: '日本語' }, defaultLocale: 'en' }`
 * - `initialGlobals = { locale: 'en', locales: { en: 'English', ja: '日本語' } }`
 *
 * DOM-free except `applyLocale`, which only touches `document.documentElement`.
 */
import { unwrapFactory } from '../../../shared/csf/factoryTags';
import { isRecord, stringOr } from '../../../shared/guards';

/** The global the toolbar menu sets and stories read. */
export const LOCALE_GLOBAL = 'locale';

/** Sent with the new locale when it is picked in the menu (`storybook-i18n`'s `EVENT_NAME`). */
export const LOCALE_CHANGED = 'LOCALE_CHANGED';

type Locales = Record<string, string>;

export type I18nParameters = {
  /** `{ code: label }` or a list of codes (the label is then the code's own name, e.g. 日本語). */
  locales?: Locales | string[];
  defaultLocale?: string;
  /** Force a writing direction instead of deriving it from the locale. */
  dir?: 'ltr' | 'rtl';
};

/** A language's name in that language (`ja` → 日本語). */
export function displayName(code: string): string {
  try {
    return new Intl.DisplayNames([code], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}

function toLocales(value: unknown): Locales | undefined {
  if (Array.isArray(value)) {
    const codes = value.filter((v): v is string => typeof v === 'string');
    return codes.length === 0
      ? undefined
      : Object.fromEntries(codes.map((c) => [c, displayName(c)]));
  }
  if (!isRecord(value)) return undefined;
  const entries = Object.entries(value).flatMap(([k, v]) => {
    if (typeof v === 'string') return [[k, v] as const];
    // storybook-i18n style: `{ en: { title: 'English', right: '🇺🇸' } }`
    if (isRecord(v) && typeof v['title'] === 'string') return [[k, v['title']] as const];
    return [];
  });
  return entries.length === 0 ? undefined : Object.fromEntries(entries);
}

type PreviewLike = { parameters: Record<string, unknown>; initialGlobals: Record<string, unknown> };

function read(preview: unknown): PreviewLike {
  const raw = unwrapFactory(preview);
  const p = isRecord(raw) ? raw : {};
  return {
    parameters: isRecord(p['parameters']) ? p['parameters'] : {},
    initialGlobals: isRecord(p['initialGlobals']) ? p['initialGlobals'] : {},
  };
}

export type I18nConfig = { locales: Locales; defaultLocale: string };

/** The locales declared by the preview file, or undefined when it declares none. */
export function i18nConfigOf(preview: unknown): I18nConfig | undefined {
  const { parameters, initialGlobals } = read(preview);
  const i18n = isRecord(parameters['i18n']) ? parameters['i18n'] : {};
  const locales = toLocales(i18n['locales']) ?? toLocales(initialGlobals['locales']);
  if (locales === undefined) return undefined;
  const first = Object.keys(locales)[0] ?? 'en';
  const defaultLocale =
    stringOr(i18n['defaultLocale']) ?? stringOr(initialGlobals['locale']) ?? first;
  return { locales, defaultLocale };
}

const RTL_LANGUAGES = new Set([
  'ar',
  'arc',
  'dv',
  'fa',
  'ha',
  'he',
  'khw',
  'ks',
  'ku',
  'ps',
  'sd',
  'ur',
  'yi',
]);

/** Writing direction of a BCP 47 locale (`ar-EG` -> rtl). */
export function directionOf(locale: string): 'ltr' | 'rtl' {
  try {
    const loc = new Intl.Locale(locale);
    // `getTextInfo()` (or the older `textInfo` getter) knows scripts too, e.g. `az-Arab`.
    const info: unknown =
      'getTextInfo' in loc && typeof loc.getTextInfo === 'function'
        ? Reflect.apply(loc.getTextInfo, loc, [])
        : Reflect.get(loc, 'textInfo');
    if (isRecord(info) && (info['direction'] === 'rtl' || info['direction'] === 'ltr'))
      return info['direction'];
    return RTL_LANGUAGES.has(loc.language) ? 'rtl' : 'ltr';
  } catch {
    return 'ltr';
  }
}
