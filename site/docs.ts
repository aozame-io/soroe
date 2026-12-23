/**
 * docs/ の Markdown を、GitHub で読める形のままサイトに載せるための読み替え。
 * サイドバーは目次の README.md から作るので、ページを足すときは目次に 1 行足すだけでよい。目次は Soroe（docs/README.md）と
 * Soroe UI（docs/ui/README.md）に 1 つずつあり、訳も同じ形で docs/<言語>/ の中にある。
 */
import { readFile } from 'node:fs/promises';
import { join, posix } from 'node:path';

import { LOCALES, translationOf } from './locales';
import { DEMO_DIR, REPO, SITE } from './meta';
import { PARTS, type Part } from './parts';

type SidebarItem = { text: string; link: string };
export type SidebarSection = { text: string; collapsed: boolean; items: SidebarItem[] };

/** サイトに載せない、開発者向けのページ（日本語）とサンプルの土台。リンクは GitHub に向ける */
export const EXCLUDED = [
  ...['', ...Object.keys(LOCALES).map((code) => `${code}/`)].flatMap((language) =>
    PARTS.map((part) => `${language}${part}README.md`),
  ),
  'ACCESSIBILITY.md',
  'AI-AGENTS.md',
  'ARCHITECTURE.md',
  'MERGE.md',
  'PLAN.md',
  'RELEASE.md',
  'STORYBOOK-PARITY.md',
  'TEST-QUALITY.md',
  '_translations.md',
  '_fixture/**',
  '.snippets/**',
];

/** 原文のうち、サイトに載せるページ（docs/ からのパス）。訳はこれと同じだけ要る */
export async function englishPages(docs: string): Promise<string[]> {
  const pages = await Array.fromAsync(new Bun.Glob('**/*.md').scan({ cwd: docs }));
  return pages.filter((page) => !isExcluded(page) && translationOf(page) === undefined).toSorted();
}

const isExcluded = (path: string): boolean =>
  EXCLUDED.some((pattern) => new Bun.Glob(pattern).match(path));

/** 目次の「## 見出し」と、その下のリンクを順に拾う。少なければ、初めから全部開いておく */
export function sidebarFromReadme(
  readme: string,
  code?: string,
  part: Part = '',
): SidebarSection[] {
  const base = code === undefined ? `/${part}` : `/${code}/${part}`;
  const sections = readme.split(/^## /mu).slice(1);
  return sections.flatMap((section, index) => {
    const heading = section.slice(0, section.indexOf('\n')).trim();
    const items = [...section.matchAll(/\[([^\]]+)\]\(\.\/([^)#]+\.md)\)/gu)].flatMap(
      ([, text = '', path = '']) =>
        isExcluded(`${part}${path}`)
          ? []
          : [{ text: text.replace(/^\w/u, (c) => c.toUpperCase()), link: `${base}${path}` }],
    );
    return items.length === 0
      ? []
      : [{ text: heading, collapsed: sections.length > 3 && index > 1, items }];
  });
}

/** 目次を読んで、片方の側のサイドバーを作る */
export async function readSidebar(
  docs: string,
  part: Part,
  code?: string,
): Promise<SidebarSection[]> {
  const readme = await readFile(join(docs, code ?? '', part, 'README.md'), 'utf8');
  return sidebarFromReadme(readme, code, part);
}

/**
 * docs/ のページに書いたリンクの、サイトでの行き先。そのままでよければ undefined。
 * - サイトに無いファイル（../README.md・examples/・PLAN.md など）は GitHub へ
 * - 例のカタログ（絶対 URL で書いてある）は同じサイトの中へ。手元の preview でもそのまま開ける。
 *   base（/soroe/）は VitePress が付ける
 */
export function siteHref(page: string, href: string): string | undefined {
  if (href.startsWith(`${SITE}${DEMO_DIR}/`)) return `/${href.slice(SITE.length)}`;
  if (/^(?:[a-z]+:|[/#])/iu.test(href)) return undefined;
  const [path = '', hash] = href.split('#');
  const target = posix.join('docs', posix.dirname(page), path);
  const inDocs = target.startsWith('docs/') && !isExcluded(target.slice('docs/'.length));
  if (inDocs) return undefined;
  return `${REPO}/blob/main/${target}${hash === undefined ? '' : `#${hash}`}`;
}

/** 行の折り返しの前後が、漢字・かな（約物を含む）どうしか、どちらかが全角の約物 */
const BETWEEN_CJK =
  /[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\u3000-\u303F\u30FC\uFF00-\uFFEF“”]\n[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\u3000-\u303F\u30FC\uFF00-\uFFEF“”]|[、。，；：（）「」]\n|\n[、。，；：（）「」]/u;

/**
 * 訳の本文（markdown-it の inline の中身）から、日本語・中国語の字のあいだの折り返しを消す。残すと画面で空白になる。
 * リンクや太字の印は飛ばして、前後の文字で決める。
 */
export function joinCjkLines(tokens: { type: string; content: string }[]): void {
  const inline = tokens.filter(({ type, content }) => content !== '' || type === 'softbreak');
  for (const [i, token] of inline.entries()) {
    const before = inline[i - 1]?.content.slice(-1) ?? '';
    const after = inline[i + 1]?.content.slice(0, 1) ?? '';
    if (token.type === 'softbreak' && BETWEEN_CJK.test(`${before}\n${after}`)) token.type = 'text';
  }
}

/** 見出しの id。docs/ の `#…` は GitHub で開けるように書くので、サイトも GitHub と同じ作り方にする */
export const slugify = (heading: string): string =>
  heading
    .trim()
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replaceAll(' ', '-');

/** サイトのページ（パス → HTML）にある、行き先の見出しが無い `#…` のリンク。`base` はサイトを置くパス */
export function deadAnchors(pages: ReadonlyMap<string, string>, base: string): string[] {
  const dead: string[] = [];
  for (const [page, html] of pages) {
    for (const [, path = '', hash = ''] of html.matchAll(/<a [^>]*?href="([^"#]*)#([^"]+)"/gu)) {
      if (/^[a-z]+:/iu.test(path)) continue;
      const from = path === '' ? page : posix.join(posix.dirname(page), path);
      const site = path.startsWith(base) ? path.slice(base.length) : from;
      const target = `${site.replace(/(?:(^|\/)|\.html)$/u, (_, dir) => (dir === undefined ? '' : `${dir}index`))}.html`;
      if (pages.get(target)?.includes(`id="${decodeURIComponent(hash)}"`) !== true) {
        dead.push(`${page} の ${path}#${hash} の行き先が無い`);
      }
    }
  }
  return [...new Set(dead)];
}
