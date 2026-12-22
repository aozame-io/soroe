/**
 * Soroe's typeface for its own screens: the manager, and docs pages and the navigator in the preview.
 * Added from here and not from a stylesheet, where the bundler would inline the files: this way the
 * browser downloads a font only when a page shows text in it, so not for stories, nor when a theme
 * has its own `fontBase` / `fontCode`. The same families as in packages/ui/src/tokens/fonts.css.
 */
import mono from '../../packages/ui/src/fonts/soroe-mono.woff2';
import sans from '../../packages/ui/src/fonts/soroe-sans.woff2';
import { type Locale, setLocale } from './i18n';

let isAdded = false;

export function addFonts(): void {
  if (isAdded || typeof FontFace === 'undefined') return;
  isAdded = true;
  for (const [family, url] of [
    ['Soroe Sans', sans],
    ['Soroe Mono', mono],
  ] as const) {
    document.fonts.add(
      new FontFace(
        family,
        `url(${JSON.stringify(new URL(url, document.baseURI).href)}) format("woff2")`,
        {
          weight: '400 700',
          display: 'fallback',
        },
      ),
    );
  }
}

/** Docs pages are Soroe's own, so they are what needs its fonts. */
export function showDocsRoot(root: HTMLElement, docsRoot: HTMLElement): void {
  addFonts();
  root.hidden = true;
  docsRoot.hidden = false;
}

/** The language of Soroe's own texts in the preview, which also picks the fonts (purpose.css). */
export function showLocale(locale: Locale): void {
  void setLocale(locale); // docs pages wait for it
  document.documentElement.dataset['soroeLocale'] = locale;
}
