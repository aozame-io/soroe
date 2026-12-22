/**
 * markdownlint の規則「relative-links」: Markdown / MDX の相対リンクと画像の行き先を確かめる（.markdownlint-cli2.mjs から読む）。
 *
 * - 行き先のファイルがあるか
 * - 行き先が .md で `#…` が付いていれば、その見出しがあるか。見出しの id は、訳のページが書く
 *   `## 設定 {#configuration}` の id か、GitHub と同じ作り方のもの
 *
 * サイトのビルドもリンクを見るが、サイトに載るページどうしだけ。README・開発者向けの文書・例のカタログの MDX と、
 * サイトの外（../README.md・examples/ など）へのリンクはここでしか見ない。
 * 同じページの中の `#…` は markdownlint 自身の MD051 が見る。外の URL は、相手の都合で落ちるので見ない。
 */
/* oxlint-disable node/no-sync -- markdownlint は規則を同期で呼ぶ */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import type { MicromarkToken, Rule } from 'markdownlint';

import { slugify } from '../site/docs';

/** ページの中で `#…` の行き先になる id */
export function anchorsOf(markdown: string): Set<string> {
  const anchors = new Set<string>();
  const seen = new Map<string, number>();
  let fence: string | undefined;
  for (const line of markdown.split(/\r?\n/u)) {
    const mark = /^\s*(`{3,}|~{3,})/u.exec(line)?.[1];
    if (mark !== undefined) {
      if (fence === undefined) fence = mark;
      else if (mark.startsWith(fence)) fence = undefined;
      continue;
    }
    if (fence !== undefined) continue;
    for (const [, id = ''] of line.matchAll(/<[a-z][^>]*\s(?:id|name)="([^"]+)"/giu)) {
      anchors.add(id);
    }
    const heading = /^ {0,3}#{1,6}\s+(.*?)\s*#*\s*$/u.exec(line)?.[1];
    if (heading === undefined) continue;
    const explicit = /\{#([^}\s]+)\}$/u.exec(heading)?.[1];
    if (explicit !== undefined) {
      anchors.add(explicit);
      continue;
    }
    // リンクは文字だけが id になる
    const slug = slugify(heading.replaceAll(/!?\[([^\]]*)\]\([^)]*\)/gu, '$1'));
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    anchors.add(count === 0 ? slug : `${slug}-${String(count)}`);
  }
  return anchors;
}

/** `page`（絶対パス）に書いたリンク `href` の悪いところ。問題が無ければ undefined */
export function linkProblem(page: string, href: string): string | undefined {
  // URL・同じページの中・サイトの絶対パス（例のカタログが配る画像など）は見ない
  if (href === '' || /^(?:[a-z][a-z\d+.-]*:|[/#])/iu.test(href)) return undefined;
  const [path = '', hash = ''] = href.split('#');
  // MDX はカタログのページになるので、`../react/` のような行き先はリポジトリのフォルダーではなく配信先の URL
  if (page.endsWith('.mdx') && path.endsWith('/')) return undefined;
  const target = resolve(dirname(page), decodeURIComponent(path.replace(/\?.*$/u, '')));
  if (!existsSync(target)) return 'リンク先のファイルが無い';
  if (hash === '' || !target.endsWith('.md')) return undefined;
  return anchorsOf(readFileSync(target, 'utf8')).has(decodeURIComponent(hash))
    ? undefined
    : 'リンク先に見出しが無い';
}

const DESTINATIONS = new Set(['resourceDestinationString', 'definitionDestinationString']);

function destinations(tokens: readonly MicromarkToken[]): MicromarkToken[] {
  return tokens.flatMap((token) => [
    ...(DESTINATIONS.has(token.type) ? [token] : []),
    ...destinations(token.children),
  ]);
}

export const relativeLinks: Rule = {
  names: ['relative-links'],
  description: 'Relative links should point to an existing file and heading',
  tags: ['links'],
  parser: 'micromark',
  function: ({ name, parsers }, onError) => {
    for (const { startLine, text } of destinations(parsers.micromark.tokens)) {
      const problem = linkProblem(resolve(name), text);
      if (problem !== undefined) {
        onError({ lineNumber: startLine, detail: problem, context: text });
      }
    }
  },
};
