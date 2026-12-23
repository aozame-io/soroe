/**
 * Soroe UI のガイド（docs/ui/）の Markdown に足す読み替え。GitHub ではどちらも見えないか、ただのコードになる。
 * - ```` ```tsx file=src/Save.tsx live ```` … コードの上に、動く見本を出す。`live=320` は高さの下限（開く一覧が隠れないように）
 * - `<!-- props: Button IconButton -->` … props の表を出す
 */
import { basename } from 'node:path';

import { PROPS_JA } from '../../packages/ui-catalog/texts/propsJa';
import { PROPS_ZH } from '../../packages/ui-catalog/texts/propsZh';
import { ENGLISH, LOCALES, translationOf } from '../locales';
import type { Described, Prop } from './props';

/** 見本を置くフォルダー。サイトの直下 */
export const EXAMPLES_DIR = 'ui-examples';

/** 説明の訳。英語の説明 → 訳 */
export const DESCRIPTIONS: Record<string, Readonly<Record<string, string>>> = {
  ja: PROPS_JA,
  zh: PROPS_ZH,
};

/** 見本の名前。`ui/components/buttons.md` の `src/Save.tsx` → `ui-components-buttons-Save` */
export const exampleKey = (page: string, file?: string): string =>
  [
    ...page.replace(/\.md$/u, '').split('/'),
    ...(file === undefined ? [] : [basename(file, '.tsx')]),
  ].join('-');

const escape = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\n', ' ');
const code = (text: string): string => `<code>${escape(text)}</code>`;
/** 説明の中の `…` をコードにする */
const inline = (text: string): string =>
  text
    .split('`')
    .map((part, index) => (index % 2 === 1 ? code(part) : escape(part)))
    .join('');

/** 1 つの部品か型の表。サイトの中では Vue のテンプレートになるので、`{{` を読ませない（v-pre） */
function propsTable({ name, props, element }: Described, locale?: string): string {
  const text = (LOCALES[locale ?? ''] ?? ENGLISH).ui;
  const translated = DESCRIPTIONS[locale ?? ''] ?? {};
  const row = (prop: Prop): string => {
    const description = translated[prop.description] ?? prop.description;
    const lang = locale !== undefined && description === prop.description ? ' lang="en"' : '';
    return [
      `<tr><td>${code(prop.name)}${prop.required ? ` <em>${text.required}</em>` : ''}</td>`,
      `<td>${code(prop.type)}</td>`,
      `<td>${prop.fallback === undefined ? '' : code(prop.fallback)}</td>`,
      `<td${lang}>${inline(description)}</td></tr>`,
    ].join('');
  };
  const rest =
    element === undefined ? '' : `<p>${inline(text.element.replace('{element}', element))}</p>`;
  if (props.length === 0) return `<div v-pre class="soroe-props">${rest}</div>`;
  const heads = [text.prop, text.type, text.fallback, text.description]
    .map((head) => `<th scope="col">${head}</th>`)
    .join('');
  return [
    `<div v-pre class="soroe-props"><table tabindex="0"><caption>${code(name)}</caption>`,
    `<thead><tr>${heads}</tr></thead><tbody>${props.map(row).join('')}</tbody></table>${rest}</div>\n`,
  ].join('');
}

type Token = { type: string; info: string; content: string };

/** 1 ページの印を、見本と表に置き換える。`makeHtml` は HTML のトークンを作る（markdown-it のものをもらう） */
export function withUi<T extends Token>(
  page: string,
  tokens: readonly T[],
  described: () => ReadonlyMap<string, Described>,
  makeHtml: (html: string) => T,
): T[] {
  const { code: locale, source = page } = translationOf(page) ?? {};
  return tokens.flatMap((token) => {
    if (token.type === 'fence') {
      const file = /(?:^| )file=(?<path>\S+)/u.exec(token.info)?.groups?.['path'];
      const live = /(?:^| )live(?:=(?<height>\d+))?(?: |$)/u.exec(token.info);
      if (file === undefined || live === null) return [token];
      const height = live.groups?.['height'] ?? '0';
      const show = exampleKey(source, file);
      return [makeHtml(`<UiExample show="${show}" :height="${height}" />\n`), token];
    }
    const names = /^<!-- props: (?<names>[\w ]+) -->\s*$/u.exec(token.content)?.groups?.['names'];
    if (token.type !== 'html_block' || names === undefined) return [token];
    return names.split(' ').map((name) => {
      const found = described().get(name);
      if (found === undefined) throw new Error(`docs/${page}: ${name} は Soroe UI に無い`);
      return makeHtml(propsTable(found, locale));
    });
  });
}
