/** ドキュメントサイト（`mise run site:dev`）。ページは docs/ の Markdown をそのまま使う。 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { defineConfig } from 'vitepress';

import { EXCLUDED, sidebarFromReadme, siteHref } from '../docs';
import { BASE, REPO, SITE } from '../meta';

const docs = resolve(import.meta.dirname, '../../docs');
const description =
  'A lightweight, fast UI component catalog that runs on Bun, with the stories you already write for Storybook.';
const icon =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='4' fill='%235b5bd6'/%3E%3Cpath d='M8 3 13 8 8 13 3 8Z' fill='white'/%3E%3C/svg%3E";

/** markdown-it に VitePress が渡す env から、docs/ からのパスを取る（env の型は any。見出しだけを読む回には無い） */
function pagePath(env: unknown): string | undefined {
  return typeof env === 'object' && env !== null && 'relativePath' in env
    ? String(env.relativePath)
    : undefined;
}

export default defineConfig({
  title: 'Soroe',
  description,
  lang: 'en',
  base: BASE,
  srcDir: docs,
  srcExclude: EXCLUDED,
  cleanUrls: true,
  ignoreDeadLinks: 'localhostLinks',
  lastUpdated: true,
  sitemap: { hostname: SITE },
  head: [
    ['link', { rel: 'icon', href: icon }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Soroe' }],
    [
      'meta',
      {
        property: 'og:image',
        content:
          'https://raw.githubusercontent.com/aozame-io/soroe/main/docs/images/overview-light.png',
      },
    ],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
  ],
  transformHead({ pageData }) {
    const path = pageData.relativePath.replace(/(?:(^|\/)index)?\.md$/u, '$1');
    return [
      ['link', { rel: 'canonical', href: SITE + path }],
      ['meta', { property: 'og:title', content: pageData.title }],
      ['meta', { property: 'og:url', content: SITE + path }],
    ];
  },
  markdown: {
    languageAlias: { svg: 'xml' },
    config(md) {
      // VitePress がリンクを読み替える前に、docs/ の外を指すものと例のカタログの行き先を直す
      md.core.ruler.push('soroe-docs', (state) => {
        const page = pagePath(state.env);
        for (const token of state.tokens.flatMap((block) => block.children ?? [])) {
          // `style={{ … }}` のようなコードを Vue の式として読ませない
          if (token.type === 'code_inline') token.attrSet('v-pre', '');
          const href = token.type === 'link_open' ? token.attrGet('href') : null;
          const to = href === null || page === undefined ? undefined : siteHref(page, href);
          if (to === undefined) continue;
          token.attrSet('href', to);
          // 例のカタログはこのサイトのページではないので、サイト内の画面遷移に乗せない
          token.attrSet('target', to.startsWith('/') ? '_self' : '_blank');
        }
      });
    },
  },
  themeConfig: {
    nav: [
      { text: 'Docs', link: '/get-started/', activeMatch: '^/(?!examples|api/|$)' },
      { text: 'API', link: '/api/', activeMatch: '^/api/' },
      { text: 'Live examples', link: '/examples' },
    ],
    sidebar: sidebarFromReadme(await readFile(resolve(docs, 'README.md'), 'utf8')),
    outline: [2, 3],
    search: { provider: 'local' },
    socialLinks: [
      { icon: 'github', link: REPO },
      { icon: 'npm', link: 'https://www.npmjs.com/package/@soroe/soroe' },
    ],
    editLink: { pattern: `${REPO}/edit/main/docs/:path`, text: 'Edit this page on GitHub' },
    footer: {
      message:
        'Released under the MIT License. Not affiliated with or endorsed by Storybook or Bun.',
    },
  },
});
