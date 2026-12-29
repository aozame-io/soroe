/**
 * AI が読むドキュメント。どの言語にもある。
 * - llms.txt: ページの一覧（https://llmstxt.org）。目次（README.md）から拾うので、足すものは無い
 * - ページごとの Markdown: docs/ のページの頭に題名・URL・版を足し、リンクを絶対 URL にしたもの。llms.txt のリンク先で、
 *   ページの「ページをコピー」（theme/PageCopy.ts）がコピーするのもこれ
 */
import { posix } from 'node:path';

import { siteHref, type SidebarSection } from './docs';
import { REPO } from './meta';

/** ビルドした出力に置く名前。訳のものは、言語のフォルダに置く */
export const LLMS_FILE = 'llms.txt';

/** llms.txt の中身。`home` はこのビルドを置く URL（末尾は `/`） */
export function llmsText(
  home: string,
  summary: string,
  sections: readonly SidebarSection[],
): string {
  const blocks = sections.map(({ text, items }) =>
    [
      `## ${text}`,
      '',
      ...items.map((item) => `- [${item.text}](${home}${item.link.slice(1)})`),
    ].join('\n'),
  );
  return [
    '# Soroe',
    '',
    `> ${summary}`,
    '',
    'Every link below is a page of the documentation as Markdown.',
    '',
    blocks.join('\n\n'),
    '',
  ].join('\n');
}

type Source = {
  /** docs/ からのパス（`ja/faq.md`） */
  file: string;
  markdown: string;
  /** このビルドを置く URL（末尾は `/`） */
  home: string;
  /** まだ npm に出していない main は undefined */
  version: string | undefined;
};

const RAW = REPO.replace('//github.com/', '//raw.githubusercontent.com/');

/** ページの外に貼っても開けるリンク。ほかのページへは Markdown のまま、画像と動画は GitHub の元のファイルへ */
function absolute(href: string, { file, home, version }: Source): string {
  const to = siteHref(file, href) ?? href;
  if (to.startsWith('/')) return home + to.slice(1);
  if (/^(?:[a-z][\w+.-]*:|#)/iu.test(to)) return to;
  const path = posix.join(posix.dirname(file), to);
  if (/\.md(?:#|$)/u.test(path)) return home + path;
  return `${RAW}/${version === undefined ? 'main' : `v${version}`}/docs/${path}`;
}

/** 書き換えずに残すコード（囲みと、文の中のもの）。リンクより先に当てる */
const CODE =
  /^(?<indent> *)(?<mark>`{3,})[^\n]*\n[\s\S]*?^\k<indent>\k<mark>$|(?<tick>`+)[^`](?:(?!\n\n)[\s\S])*?\k<tick>/u;
/** 画面と GitHub のためだけの印: 訳の印、テーマの部品、GitHub だけの一言の囲み。消した所に空行を残さない */
const MARKS =
  /^(?:<!-- translated from: .*-->|<[A-Z]\w+ \/>|<div class="soroe-github-only">|<\/div>)$\n*/u;
const HEADING_ID = /(?<=^#+ .*) \{#[^}\s]+\}$/u;
const LINK = /(?<=\]\()[^\s()]+(?=\))|(?<=^src=")[^"]+(?=")/u;
const PARTS = new RegExp(
  `(?<code>${CODE.source})|(?<drop>${MARKS.source}|${HEADING_ID.source})|(?<link>${LINK.source})`,
  'gmu',
);

/** 1 ページの Markdown。頭に、どの版のどのページかを書く */
export function pageMarkdown(source: Source): string {
  const { file, markdown, home, version } = source;
  const body = markdown
    .replaceAll(PARTS, (whole: string, ...rest: unknown[]) => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 名前の付いた組は、最後の引数で来る
      const found = rest.at(-1) as Record<string, string | undefined>;
      if (found['code'] !== undefined) return whole;
      return found['link'] === undefined ? '' : absolute(whole, source);
    })
    .trim();
  const title = /^# (?<title>.+)$/mu.exec(body)?.groups?.['title'] ?? '';
  return [
    '---',
    `title: ${JSON.stringify(title)}`,
    `url: ${home}${file.replace(/(?:(?<=^|\/)index)?\.md$/u, '')}`,
    `soroe: ${version ?? 'main (not released on npm yet)'}`,
    '---',
    '',
    body,
    '',
  ].join('\n');
}
