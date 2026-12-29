/**
 * Najimu の仕組み（@najimu/docs）で作るガイドの設定。ページは docs/ の Markdown をそのまま使う。
 * いまの公開中のガイドは VitePress（.vitepress/）のほう。こちらは切り替えの準備で、`mise run guide:build` で作る。
 */
import { defineDocs } from '@najimu/docs';

import { soroeTokens } from '../examples/apps/shared/soroeTheme';
import { LOGO_ICON, LOGO_MARK } from '../src/options/logo';
import { EXCLUDED } from './docs';
import { LANGUAGE_KEY } from './firstLanguage';
import { CATALOG_DIR } from './gallery';
import { ENGLISH, LOCALES, type Locale } from './locales';
import { DEMO_DIR, FONT_CSS, NAJIMU, REPO, SHARE_IMAGE, SITE } from './meta';
import { isCurrent } from './translations';

const FOOTER =
  'Released under the MIT License. Not affiliated with or endorsed by Storybook or Bun.';

type Words = Pick<Locale, 'label' | 'lang' | 'description' | 'nav' | 'channel'> &
  Partial<Pick<Locale, 'outdated'>>;
const LANGUAGES: Record<string, Words> = { en: ENGLISH, ...LOCALES };

/** 言語ごとの言葉 */
const each = (of: (words: Words, code: string) => string): Record<string, string> =>
  Object.fromEntries(Object.entries(LANGUAGES).map(([code, words]) => [code, of(words, code)]));

/**
 * Soroe のテーマから、部品の高さだけを外したもの。カタログの画面に合わせた 32px は、指で触るガイドには小さい。
 * 外すと Najimu の高さ（マウスで 36px、指で 44px）になる
 */
const { controlHeight: _catalogHeight, ...guideTokens } = soroeTokens;

export default defineDocs({
  name: 'Soroe',
  url: SITE,
  repository: REPO,
  package: '@soroe/soroe',
  install: 'bun add -d {package}@{tag}',
  languages: Object.fromEntries(
    Object.entries(LANGUAGES).map(([code, { label, lang, description, channel, outdated }]) => [
      code,
      {
        label,
        lang,
        description,
        words: {
          ...channel,
          ...(outdated === undefined
            ? {}
            : { outdated: outdated.text, outdatedLink: outdated.link }),
        },
      },
    ]),
  ),
  exclude: EXCLUDED,
  search: {
    // どの質問にも少しずつ近い、一覧と知らせのページは出さない
    meaning: {
      exclude: [
        'index.md',
        'whats-new.md',
        'gallery.md',
        'examples.md',
        'get-started/video-tour.md',
      ],
    },
  },
  folders: [DEMO_DIR, CATALOG_DIR],
  // 例のカタログは、絶対 URL で書いてある。手元の preview でもそのまま開けるように、同じサイトの中へ
  resolveLink: (_, href) =>
    href.startsWith(`${SITE}${DEMO_DIR}/`) ? `/${href.slice(SITE.length)}` : undefined,
  theme: guideTokens,
  logo: LOGO_MARK,
  icon: LOGO_ICON,
  image: SHARE_IMAGE,
  nav: [
    { text: each(({ nav }) => nav.docs), link: 'get-started/index.md' },
    { text: each(({ nav }) => nav.api), link: 'api/index.md' },
    { text: each(({ nav }) => nav.examples), link: 'examples.md' },
    { text: each(({ nav }) => nav.gallery), link: 'gallery.md' },
    {
      text: 'Najimu',
      link: each((_, code) => (code === 'en' ? NAJIMU : `${NAJIMU}${code}/`)),
    },
  ],
  footer: { en: FOOTER, ...footers() },
  styles: ['./site/guide/parts.css', './site/guide/guide.css'],
  head: ({ base }) => [
    // 日本語の書体。guide/build.ts がビルドの最後に作る（guide:dev には無く、端末のフォントになる）
    `<link rel="stylesheet" href="${base}${FONT_CSS}">`,
  ],
  pages: { index: './site/guide/Home.tsx' },
  blocks: { CatalogGallery: './site/guide/Gallery.tsx' },
  wide: ['gallery.md'],
  isOutdated: (original, translated) => !isCurrent(original, translated),
  out: 'site/.guide/dist',
  // 明暗は、同じドメインの Najimu のガイドと分ける
  storage: { language: LANGUAGE_KEY, theme: 'soroe-site-theme', layout: 'soroe-site-layout' },
});

function footers(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(LOCALES).map(([code, { theme }]) => [code, theme.footer?.message ?? FOOTER]),
  );
}
