/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from '#jsx';

import {
  AllWordsContext,
  LocaleContext,
  localeTag,
  NO_PROVIDER,
  TokensContext,
  UiContext,
  useUi,
  WordsContext,
  type Theme,
  type Ui,
} from './context';
import { directionOf } from './dates';
import { linkOf, pageOf, type LinkClick } from './follow';
import { providerStyles } from './providerStyles';
import { tokenStyle, type Tokens } from './tokens';
import { wordsFor, type WordsByLanguage } from './words';

import s from './provider.module.css';

export type UiProviderProps = {
  /** The language and the country: `ja-JP`. They decide the dates, the digits and the direction. */
  locale?: string | undefined;
  /** Which way it is written. Else as the locale is. */
  dir?: 'ltr' | 'rtl' | undefined;
  /** `system` follows the setting of the device. Left out it is light, or that of the provider around. */
  theme?: Theme | undefined;
  /**
   * The app's own colors, corners and fonts: `{ accent: { light: '#0f7b4d', dark: '#5fd39f' } }`. The text on
   * a color and the pale one behind text come with it. A provider inside keeps them.
   */
  tokens?: Tokens | undefined;
  /** What the components say themselves, by language: `{ ja }`. Else it is English. */
  words?: WordsByLanguage | undefined;
  /** Called when the app changed one with `useUi`, to keep it for the next visit. */
  onChange?: (chosen: { locale: string | undefined; theme: Theme }) => void;
  /**
   * Goes to another page of the app without loading it: `navigate={router.push}`. It gets the `href` of the
   * links in it. Those to other sites, to a new tab or with `rel="external"` stay with the browser.
   */
  navigate?: ((href: string) => void) | undefined;
  /** For a page with a strict Content-Security-Policy: the nonce of its `style-src`. */
  nonce?: string;
  /** `false` leaves the styles out, for a page that links `@soroe/ui/styles.css`. */
  styles?: boolean;
  children?: ReactNode;
};

const THEME = 'data-soroe-theme';

/**
 * Around the whole app, once, inside `<body>`: the language and the theme for all that is in it. With
 * hono/jsx on a server it also puts the styles on the page; elsewhere the components bring theirs.
 */
export function UiProvider({
  dir,
  tokens,
  words,
  onChange,
  navigate,
  nonce,
  styles = true,
  children,
  ...props
}: UiProviderProps) {
  const outer = useUi();
  const outerAll = useContext(AllWordsContext);
  const outerStyle = useContext(TokensContext);
  const isOutermost = outer === NO_PROVIDER;
  const given = {
    locale: localeTag(props.locale) ?? outer.locale,
    theme: props.theme ?? outer.theme,
  };
  /** What was chosen inside, until the app gives something else than it did then. */
  const [chosen, setChosen] = useState({ given, now: given });
  const locale = chosen.given.locale === given.locale ? chosen.now.locale : given.locale;
  const theme = chosen.given.theme === given.theme ? chosen.now.theme : given.theme;
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  // The same object while nothing changed, so that nothing is drawn again for it
  const ui = useMemo((): Ui => {
    const change = (now: Pick<Ui, 'locale' | 'theme'>): void => {
      setChosen({ given: { locale: given.locale, theme: given.theme }, now });
      onChangeRef.current?.(now);
    };
    return {
      locale,
      theme,
      setLocale: (next) => change({ locale: localeTag(next) ?? locale, theme }),
      setTheme: (next) => change({ locale, theme: next }),
    };
  }, [locale, theme, given.locale, given.theme]);
  useEffect(() => {
    // The page behind the app, its scrollbars, and what an app puts beside it
    if (!isOutermost) return undefined;
    const page = document.documentElement;
    const before = page.getAttribute(THEME);
    page.setAttribute(THEME, theme);
    return () => {
      if (before === null) page.removeAttribute(THEME);
      else page.setAttribute(THEME, before);
    };
  }, [isOutermost, theme]);
  const style = useMemo(
    () => (tokens === undefined ? outerStyle : { ...outerStyle, ...tokenStyle(tokens) }),
    [outerStyle, tokens],
  );
  useEffect(() => {
    if (!isOutermost || style === undefined) return undefined;
    const page = document.documentElement.style;
    Object.entries(style).forEach(([name, value]) => {
      page.setProperty(name, value);
    });
    return () => {
      Object.keys(style).forEach((name) => {
        page.removeProperty(name);
      });
    };
  }, [isOutermost, style]);
  const follow = (e: LinkClick & Pick<MouseEvent, 'defaultPrevented' | 'preventDefault'>): void => {
    const link = e.defaultPrevented ? undefined : linkOf(e);
    const page = link === undefined ? undefined : pageOf(link);
    if (page === undefined) return;
    e.preventDefault();
    navigate?.(page);
  };
  // A provider inside may have another language than the one the words outside were picked for
  const allWords = useMemo(
    () => (words === undefined ? outerAll : { ...outerAll, ...words }),
    [outerAll, words],
  );
  const ownWords = wordsFor(locale, allWords);
  return (
    <UiContext.Provider value={ui}>
      <LocaleContext.Provider value={locale}>
        <AllWordsContext.Provider value={allWords}>
          <WordsContext.Provider value={ownWords}>
            <TokensContext.Provider value={style}>
              <div
                className={s['provider']}
                lang={locale}
                dir={dir ?? (locale === undefined ? undefined : directionOf(locale))}
                data-soroe-theme={theme}
                style={style}
                {...(navigate === undefined ? {} : { onClick: follow })}
              >
                {isOutermost && styles && providerStyles !== '' ? (
                  // oxlint-disable-next-line react/no-danger -- the design system's own CSS, put in by the build
                  <style nonce={nonce} dangerouslySetInnerHTML={{ __html: providerStyles }} />
                ) : null}
                {children}
              </div>
            </TokensContext.Provider>
          </WordsContext.Provider>
        </AllWordsContext.Provider>
      </LocaleContext.Provider>
    </UiContext.Provider>
  );
}
