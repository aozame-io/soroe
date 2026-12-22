/**
 * 初めて来た人に、ブラウザの言語のページを出す。英語のページの <head> に入れる（config.ts）。
 *
 * - 言語のメニューで選んだ人には、選んだ言語を出し続ける（theme/index.ts が覚える）
 * - `/ja/` のように言語の決まったページは、そのまま開く（このスクリプトを入れない）
 * - 言語の選び方は、カタログの画面（src/client/i18n.ts の pickLocale）と同じ
 */

/** 選んだ言語を覚えておく localStorage のキー。値は VitePress の locales のキー（英語は `root`） */
export const LANGUAGE_KEY = 'soroe-site-language';

type Page = {
  location: Pick<Location, 'origin' | 'pathname' | 'search' | 'hash' | 'replace'>;
  document: Pick<Document, 'referrer'>;
  navigator: Pick<Navigator, 'languages'>;
  localStorage: Pick<Storage, 'getItem' | 'setItem'>;
};

/** 文字列にしてページに書くので、外の変数を使わない。 */
export function openFirstLanguage(
  page: Page,
  base: string,
  codes: readonly string[],
  key: string,
): void {
  const { origin, pathname, search, hash } = page.location;
  const path = pathname.slice(base.length);
  const from = page.document.referrer.split(/[?#]/u, 1)[0];
  // 訳のページから「English」を新しいタブで開いた。これも、選んだことになる
  const choseEnglish = codes.some((code) => from === `${origin}${base}${code}/${path}`);
  let chosen: string | null = null;
  try {
    if (choseEnglish) page.localStorage.setItem(key, 'root');
    chosen = page.localStorage.getItem(key);
  } catch {
    // 保存を禁じているブラウザ。毎回ブラウザの言語で決める
  }
  if (choseEnglish) return;
  const match = (tag: string): string | undefined => {
    const [language = '', ...rest] = tag.toLowerCase().split('-');
    if (language === 'en') return 'root';
    // 中国語の訳は簡体字だけ。繁体字の人には出さない
    const traditional = rest.some((part) => ['hant', 'tw', 'hk', 'mo'].includes(part));
    if (language === 'zh' && traditional && !rest.includes('hans')) return undefined;
    return codes.includes(language) ? language : undefined;
  };
  const wanted = chosen ?? page.navigator.languages.map(match).find((code) => code !== undefined);
  if (wanted === undefined || !codes.includes(wanted)) return;
  // 戻るボタンで英語のページに戻って、また飛ばされることがないように、履歴を置き換える
  page.location.replace(`${base}${wanted}/${path}${search}${hash}`);
}

/** <head> に書くスクリプト */
export const firstLanguageScript = (base: string, codes: readonly string[]): string =>
  `(${openFirstLanguage.toString()})(window,${[base, codes, LANGUAGE_KEY].map((value) => JSON.stringify(value)).join(',')})`;
