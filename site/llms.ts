/**
 * llms.txt: サイトのページの一覧を、AI が読む形（https://llmstxt.org）で出す。リンク先は HTML ではなく、
 * docs/ の Markdown をそのまま置いたもの。ページは目次（README.md）から拾うので、足すものは無い。
 * 英語（原文）だけを載せる。
 */
import type { SidebarSection } from './docs';

/** ビルドした出力に置く名前 */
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

/** llms.txt から行けるページ（docs/ からのパス）。この Markdown を出力に置く */
export const llmsPages = (sections: readonly SidebarSection[]): string[] => [
  ...new Set(sections.flatMap(({ items }) => items.map(({ link }) => link.slice(1)))),
];
