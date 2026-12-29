/** The texts in the languages of the catalog UI, by the English text. */
const WORDS = {
  ja: { 'Near in meaning': '意味の近いもの', 'Getting ready…': '準備しています…' },
  'zh-CN': { 'Near in meaning': '含义相近', 'Getting ready…': '正在准备…' },
} as const;

/** The UI sets its language on the page before it draws. */
export function t(text: keyof (typeof WORDS)['ja']): string {
  const { lang } = document.documentElement;
  return lang === 'ja' || lang === 'zh-CN' ? WORDS[lang][text] : text;
}
