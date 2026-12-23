import { en, type Words } from './words';

/** The words of each language, by its tag: `ja`, `zh-Hans`, `pt-BR`. What is left out stays English. */
export type WordsByLanguage = Partial<Record<string, Partial<Words>>>;

const whole = new WeakMap<Partial<Words>, Words>();
/** The words for a locale: `zh-CN` finds `zh-CN`, `zh-Hans` or `zh`, in this order. */
export function wordsFor(locale: string | undefined, all: WordsByLanguage | undefined): Words {
  if (locale === undefined || all === undefined) return en;
  const { baseName, language, script } = new Intl.Locale(locale).maximize();
  const { region = '' } = new Intl.Locale(baseName);
  const own =
    all[new Intl.Locale(locale).baseName] ??
    all[`${language}-${region}`] ??
    all[`${language}-${script ?? ''}`] ??
    all[language];
  if (own === undefined) return en;
  // The same object as before, so that nothing is drawn again for it
  const words = whole.get(own) ?? { ...en, ...own };
  whole.set(own, words);
  return words;
}
