/**
 * llms.txt: サイトのページの一覧を、AI が読む形（https://llmstxt.org）で出す。リンク先は HTML ではなく、
 * docs/ の Markdown をそのまま置いたもの。ページは目次（README.md）から拾うので、足すものは無い。
 * 英語（原文）だけを載せる。
 */
import type { SidebarSection } from './docs';

/** サイトの 1 つの側（Soroe・Soroe UI）の、名前と目次 */
export type LlmsPart = { title: string; sections: readonly SidebarSection[] };

/** ビルドした出力に置く名前 */
export const LLMS_FILE = 'llms.txt';

/**
 * llms.txt の中身。`home` はこのビルドを置く URL（末尾は `/`）。1 つ目の側の見出しはそのまま、
 * 2 つ目からは「側の名前: 見出し」にする。
 */
export function llmsText(home: string, summary: string, parts: readonly LlmsPart[]): string {
  const [first] = parts;
  const blocks = parts.flatMap((part) =>
    part.sections.map(({ text, items }) =>
      [
        `## ${part === first ? text : `${part.title}: ${text}`}`,
        '',
        ...items.map((item) => `- [${item.text}](${home}${item.link.slice(1)})`),
      ].join('\n'),
    ),
  );
  return [
    `# ${first?.title ?? ''}`,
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
export const llmsPages = (parts: readonly LlmsPart[]): string[] => [
  ...new Set(
    parts.flatMap(({ sections }) =>
      sections.flatMap(({ items }) => items.map(({ link }) => link.slice(1))),
    ),
  ),
];
