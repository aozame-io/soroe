/**
 * docs/ のうち、サイトに載せるページと、目次（docs/README.md）の中身。サイドバーは @najimu/docs が同じ目次から作るので、
 * ページを足すときは目次に 1 行足すだけでよい。訳の目次も同じ形で docs/<言語>/ の中にある。
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { LOCALES, translationOf } from './locales';

type SidebarItem = { text: string; link: string };
export type SidebarSection = { text: string; items: SidebarItem[] };

/** サイトに載せない、開発者向けのページ（日本語）とサンプルの土台。リンクは GitHub に向ける */
export const EXCLUDED = [
  'README.md',
  ...Object.keys(LOCALES).map((code) => `${code}/README.md`),
  'ACCESSIBILITY.md',
  'AI-AGENTS.md',
  'ARCHITECTURE.md',
  'DATA.md',
  'MERGE.md',
  'PLAN.md',
  'RELEASE.md',
  'STORYBOOK-PARITY.md',
  'TEST-QUALITY.md',
  'UI.md',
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

/** 目次の「## 見出し」と、その下のリンクを順に拾う */
export function sidebarFromReadme(readme: string, code?: string): SidebarSection[] {
  const base = code === undefined ? '/' : `/${code}/`;
  const sections = readme.split(/^## /mu).slice(1);
  return sections.flatMap((section) => {
    const heading = section.slice(0, section.indexOf('\n')).trim();
    const items = [...section.matchAll(/\[([^\]]+)\]\(\.\/([^)#]+\.md)\)/gu)].flatMap(
      ([, text = '', path = '']) =>
        isExcluded(path)
          ? []
          : [{ text: text.replace(/^\w/u, (c) => c.toUpperCase()), link: `${base}${path}` }],
    );
    return items.length === 0 ? [] : [{ text: heading, items }];
  });
}

/** 目次を読んで、サイドバーを作る */
export async function readSidebar(docs: string, code?: string): Promise<SidebarSection[]> {
  const readme = await readFile(join(docs, code ?? '', 'README.md'), 'utf8');
  return sidebarFromReadme(readme, code);
}
