/**
 * docs/ の Markdown を、GitHub で読める形のままサイトに載せるための読み替え。
 * サイドバーは docs/README.md の目次から作るので、ページを足すときは目次に 1 行足すだけでよい。
 */
import { posix } from 'node:path';

import { DEMO_DIR, REPO, SITE } from './meta';

type SidebarItem = { text: string; link: string };
type SidebarSection = { text: string; collapsed: boolean; items: SidebarItem[] };

/** サイトに載せない、開発者向けのページ（日本語）とサンプルの土台。リンクは GitHub に向ける */
export const EXCLUDED = [
  'README.md',
  'AI-AGENTS.md',
  'PLAN.md',
  'RELEASE.md',
  'STORYBOOK-PARITY.md',
  'TEST-QUALITY.md',
  '_fixture/**',
  '.snippets/**',
];

const isExcluded = (path: string): boolean =>
  EXCLUDED.some((pattern) => new Bun.Glob(pattern).match(path));

/** docs/README.md の「## 見出し」と、その下のリンクを順に拾う */
export function sidebarFromReadme(readme: string): SidebarSection[] {
  return readme
    .split(/^## /mu)
    .slice(1)
    .flatMap((section, index) => {
      const heading = section.slice(0, section.indexOf('\n')).trim();
      const items = [...section.matchAll(/\[([^\]]+)\]\(\.\/([^)#]+\.md)\)/gu)].flatMap(
        ([, text = '', path = '']) =>
          isExcluded(path)
            ? []
            : [{ text: text.replace(/^\w/u, (c) => c.toUpperCase()), link: `/${path}` }],
      );
      return items.length === 0 ? [] : [{ text: heading, collapsed: index > 1, items }];
    });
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
