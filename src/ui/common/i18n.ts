/**
 * The language of the catalog's own UI (not of the stories: that is the i18n addon). The English text
 * is the key, so code reads as before; other languages are dictionaries in ./locales, loaded only
 * when used.
 *
 * To add a language: a dictionary in ./locales (the type asks for every message), and a line in
 * `LOCALES`, `LANGUAGES`, `matchLocale` and `load`.
 */
import type { Locale } from '../../shared/model/locale';
import type { MessageKey, Messages } from '../locales/ja';

export { LOCALES, type Locale } from '../../shared/model/locale';

/** Every language of the UI, by its own name. */
export const LANGUAGES = {
  en: 'English',
  ja: '日本語',
  'zh-CN': '简体中文',
} as const satisfies Record<Locale, string>;

type Params = Record<string, string | number>;

let locale: Locale = 'en';
let messages: Messages | undefined;

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && Object.hasOwn(LANGUAGES, value);

/** The UI language for a language tag. Traditional Chinese has no dictionary, so it has no match. */
function matchLocale(tag: string): Locale | undefined {
  const [language, ...rest] = tag.toLowerCase().split('-');
  if (language === 'en' || language === 'ja') return language;
  const traditional = rest.some((part) => ['hant', 'tw', 'hk', 'mo'].includes(part));
  return language === 'zh' && (rest.includes('hans') || !traditional) ? 'zh-CN' : undefined;
}

/** The user's own choice, else the project's, else the browser's first supported language. */
export function pickLocale(
  chosen: unknown,
  configured: unknown,
  browser: readonly string[],
): Locale {
  if (isLocale(chosen)) return chosen;
  if (isLocale(configured)) return configured;
  return browser.map(matchLocale).find((l) => l !== undefined) ?? 'en';
}

async function load(next: Locale): Promise<Messages | undefined> {
  if (next === 'ja') {
    const { ja } = await import('../locales/ja');
    return ja;
  }
  if (next === 'zh-CN') {
    const { zhCn } = await import('../locales/zhCn');
    return zhCn;
  }
  return undefined;
}

async function change(next: Locale): Promise<void> {
  try {
    messages = await load(next);
    locale = next;
  } catch (error) {
    console.error(`[soroe] could not load the UI language "${next}"`, error);
  }
}

let ready = Promise.resolve();

/** Switches `t()` to a language. If its dictionary cannot be loaded, the UI keeps the old one. */
export function setLocale(next: Locale): Promise<void> {
  if (next !== locale) ready = change(next);
  return ready;
}

/** Resolves once the language of the last `setLocale()` can be used. */
export const localeReady = (): Promise<void> => ready;

export const currentLocale = (): Locale => locale;

/**
 * `lang` for an element whose text is from `t()`, where the page around it may be in another language:
 * docs pages are in the project's (WCAG 3.1.2). Nothing when the page is in the UI's language.
 */
export const uiLang = (): { lang?: Locale } =>
  document.documentElement.lang === locale ? {} : { lang: locale };

const PLACEHOLDER = /\{(?<name>\w+)\}/gu;

/** `text` in the UI's language, with `{name}` replaced from `params`. */
export function t(text: MessageKey, params: Params = {}): string {
  return (messages?.[text] ?? text).replaceAll(PLACEHOLDER, (whole, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : whole,
  );
}

/** `t()` with elements in the sentence, which each language puts in its own place. */
export function tNodes<T>(text: MessageKey, nodes: Record<string, T>): (T | string)[] {
  return t(text)
    .split(/(\{\w+\})/u)
    .filter((part) => part !== '')
    .map((part) => nodes[part.slice(1, -1)] ?? part);
}
