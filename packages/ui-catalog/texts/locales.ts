/**
 * The languages of the toolbar (`parameters.i18n.locales`), and the one the sidebar starts in. The
 * catalog itself learns the components' language only when the canvas has loaded: until then the
 * sidebar would be in English, and change a moment later.
 */

/** English first, and with it the words of `UiProvider`: the play functions look for them. */
export const LOCALES = {
  'en-US': 'English',
  'ja-JP': '日本語',
  'zh-CN': '简体中文',
  'de-DE': 'Deutsch',
  'ar-EG': 'العربية',
  'th-TH': 'ไทย',
};

function parse(tag: string): Intl.Locale | undefined {
  try {
    return new Intl.Locale(tag).maximize();
  } catch {
    return undefined;
  }
}

/**
 * The language the catalog is about to choose for a first visit (`componentLocale: 'browser'`): the
 * first one the reader wants that the toolbar has, in the same script (zh-TW is not served by zh-CN).
 */
export function browserLanguage(wanted: readonly string[]): string {
  const offered = Object.keys(LOCALES).map((tag) => parse(tag));
  for (const tag of wanted) {
    const want = parse(tag);
    const found = offered.find(
      (locale) =>
        want !== undefined && locale?.language === want.language && locale.script === want.script,
    );
    if (found !== undefined) return found.language;
  }
  return 'en';
}
