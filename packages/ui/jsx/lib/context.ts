/** What the provider hands down. Three contexts, so that a change draws only what reads it. */
import { createContext, useContext, useEffect, useState } from '#jsx';

import type { TokenStyle } from './tokens';
import { en, type Words, type WordsByLanguage } from './words';

/** `system` follows the setting of the device. */
export type Theme = 'light' | 'dark' | 'system';

export type Ui = {
  /** Undefined where the app gave none: the components then go by the `lang` of the page. */
  locale: string | undefined;
  theme: Theme;
  /** Changes it for everything in the provider. */
  setLocale: (locale: string) => void;
  setTheme: (theme: Theme) => void;
};

const nothing = (): void => undefined;
export const NO_PROVIDER: Ui = {
  locale: undefined,
  theme: 'light',
  setLocale: nothing,
  setTheme: nothing,
};

export const LocaleContext = /* @__PURE__ */ createContext<string | undefined>(undefined);
export const WordsContext = /* @__PURE__ */ createContext<Words>(en);
/** Only providers read it: the words of every language the app gave, for a provider inside. */
export const AllWordsContext = /* @__PURE__ */ createContext<WordsByLanguage | undefined>(
  undefined,
);
/** Only providers read it: a theme inside starts from the design system's own values again. */
export const TokensContext = /* @__PURE__ */ createContext<TokenStyle | undefined>(undefined);
/** Set by an `AppLayout` whose pages are folded to a row of icons: a `NavList` in it is `compact`. */
export const NavCompactContext = /* @__PURE__ */ createContext(false);
export const UiContext = /* @__PURE__ */ createContext<Ui>(NO_PROVIDER);

/**
 * A locale as `Intl` takes it: `en_US` and `EN-us` are `en-US`. What is not a locale (`''`, a typo)
 * is as if none was given, so that a wrong setting does not take the page down.
 */
export function localeTag(locale: string | undefined): string | undefined {
  if (locale === undefined) return undefined;
  try {
    return Intl.getCanonicalLocales(locale.replaceAll('_', '-'))[0];
  } catch {
    return undefined;
  }
}

/** The language and the theme of the app, and how to change them: for a switch in a header. */
export const useUi = (): Ui => useContext(UiContext);

/** The words the components say themselves, in the language of the app. */
export const useWords = (): Words => useContext(WordsContext);

/** The locale of the provider, if there is one. */
export const useGivenLocale = (): string | undefined => useContext(LocaleContext);

/**
 * The locale of a component: its own, that of the provider, or the `lang` of the page. A server does
 * not know the page, so that comes only after the first draw.
 */
export function useLocale(own: string | undefined): string {
  const given = useGivenLocale();
  const [page, setPage] = useState<string | undefined>(undefined);
  const known = localeTag(own) ?? given;
  useEffect(() => {
    if (known === undefined) setPage(localeTag(document.documentElement.lang));
  }, [known]);
  return known ?? page ?? 'en';
}
