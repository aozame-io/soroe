/** ドキュメントサイト（`mise run site:dev`）。ページは docs/ の Markdown をそのまま使う。 */
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import {
  defineConfig,
  type AdditionalConfig,
  type DefaultTheme,
  type LocaleConfig,
} from 'vitepress';

import { currentChannel, uiMenu } from '../channels';
import { EXCLUDED, joinCjkLines, readSidebar, siteHref, slugify } from '../docs';
import { firstLanguageScript } from '../firstLanguage';
import { ENGLISH, LOCALES, translationOf } from '../locales';
import { BASE, DEMO_DIR, FONT_CSS, REPO, SITE } from '../meta';
import { partOf, UI_LABELS } from '../parts';
import { isCurrent } from '../translations';
import { examplesInDev } from '../ui/examples';
import { withUi } from '../ui/markdown';
import { describeUi, type Described } from '../ui/props';

const docs = resolve(import.meta.dirname, '../../docs');
const channel = currentChannel(process.env);
/** Soroe UI の props。型を読むのに 1 秒ほどかかるので、表のあるページを出すときまで待つ */
let described: ReadonlyMap<string, Described> | undefined;
/** このビルドを置く URL */
const home = SITE + channel.path;
const icon =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='4' fill='%235b5bd6'/%3E%3Cpath d='M8 3 13 8 8 13 3 8Z' fill='white'/%3E%3C/svg%3E";

/** 既定のテーマの設定に、ページの上の断り書き（theme/index.ts が出す）を足したもの */
export type ThemeConfig = DefaultTheme.Config & {
  notice: ReturnType<typeof currentChannel>['notice'];
};

/** SNS などに貼られたときの、サイトの名前と絵 */
const shared = (name: string, image?: string): [string, Record<string, string>][] => [
  ['meta', { property: 'og:site_name', content: name }],
  [
    'meta',
    { name: 'twitter:card', content: image === undefined ? 'summary' : 'summary_large_image' },
  ],
  ...(image === undefined
    ? []
    : [
        ['meta', { property: 'og:image', content: image }] satisfies [
          string,
          Record<string, string>,
        ],
      ]),
];

const RAW = 'https://raw.githubusercontent.com/aozame-io/soroe/main';

const NOINDEX: [string, Record<string, string>] = ['meta', { name: 'robots', content: 'noindex' }];

/** markdown-it に VitePress が渡す env から、docs/ からのパスを取る（env の型は any。見出しだけを読む回には無い） */
function pagePath(env: unknown): string | undefined {
  return typeof env === 'object' && env !== null && 'relativePath' in env
    ? String(env.relativePath)
    : undefined;
}

type Labels = Pick<(typeof LOCALES)[string], 'nav'>;

const nav = ({ nav: text }: Labels, code?: string): DefaultTheme.NavItem[] => {
  const base = code === undefined ? '/' : `/${code}/`;
  return [
    {
      text: text.docs,
      link: `${base}get-started/`,
      activeMatch: `^${base}(?!examples|gallery|api/|$)`,
    },
    { text: text.api, link: `${base}api/`, activeMatch: `^${base}api/` },
    { text: text.examples, link: `${base}examples` },
    { text: text.gallery, link: `${base}gallery` },
    { text: 'Soroe UI', link: `${base}ui/` },
    ...(channel.menu.length > 1 ? [{ text: channel.label, items: channel.menu }] : []),
  ];
};

/** Soroe UI の側のヘッダー。Soroe へのリンクは、戻る 1 つだけ */
const uiNav = (text: (typeof UI_LABELS)[string], base: string): DefaultTheme.NavItem[] => {
  const menu = uiMenu(channel.menu);
  return [
    {
      text: text.guide,
      link: `${base}install`,
      activeMatch: `^${base}(?:install|theming|forms|languages|accessibility)`,
    },
    { text: text.components, link: `${base}components/`, activeMatch: `^${base}components/` },
    { text: text.icons, link: `${base}icons` },
    { text: text.catalog, link: `/${DEMO_DIR}/ui/`, target: '_self' },
    { text: text.soroe, link: base.slice(0, -'ui/'.length) },
    ...(menu.length > 1 ? [{ text: channel.label, items: menu }] : []),
  ];
};

/**
 * Soroe UI（docs/ui/ と訳の ui/）を、Soroe とは別のサイトとして見せる設定。
 * ビルドは 1 つのままなので、行き来するリンクや切れたリンクの検査はそのまま効く。
 */
async function uiSites(): Promise<Record<string, AdditionalConfig<ThemeConfig>>> {
  const entries = Object.entries(UI_LABELS).map(async ([key, labels]) => {
    const code = key === 'root' ? undefined : key;
    const base = code === undefined ? '/ui/' : `/${code}/ui/`;
    const config: AdditionalConfig<ThemeConfig> = {
      title: 'Soroe UI',
      description: labels.description,
      themeConfig: {
        // テーマは logoLink に base を付けない
        logoLink: BASE + channel.path + base.slice(1),
        nav: uiNav(labels, base),
        sidebar: await readSidebar(docs, 'ui/', code),
        // 索引は言語ごとに 1 つなので、探すときに Soroe UI のページだけに絞る（Soroe の側は下の設定で逆に絞る）
        search: {
          provider: 'local',
          options: {
            miniSearch: {
              searchOptions: { filter: ({ id }: { id: string }) => /^[^#]*\/ui\//u.test(id) },
            },
          },
        },
        socialLinks: socialLinks('@soroe/ui'),
      },
    };
    return [base, config] as const;
  });
  return Object.fromEntries(await Promise.all(entries));
}

const socialLinks = (name: string): DefaultTheme.SocialLink[] => [
  { icon: 'github', link: REPO },
  { icon: 'npm', link: `https://www.npmjs.com/package/${name}` },
];

async function translated(): Promise<LocaleConfig<DefaultTheme.Config>> {
  const entries = Object.entries(LOCALES).map(async ([code, locale]) => {
    const themeConfig: DefaultTheme.Config = {
      ...locale.theme,
      nav: nav(locale, code),
      sidebar: await readSidebar(docs, '', code),
    };
    const { label, lang, description } = locale;
    return [code, { label, lang, description, themeConfig }] as const;
  });
  return Object.fromEntries(await Promise.all(entries));
}

/**
 * 検索の索引と検索語を単語に分ける。VitePress の既定は空白と記号で切るだけなので、日本語・中国語は
 * 1 文がまるごと 1 語になって途中の語で当たらない。漢字・かなの続きは 2 文字ずつに分ける。
 * 文字列にしてブラウザにも渡されるので、外の変数を使わない。
 */
function tokenize(text: string): string[] {
  return text.split(/[\n\r\p{Z}\p{P}]+/u).flatMap((word) =>
    word.split(/([\p{sc=Han}\p{sc=Hira}\p{sc=Kana}ー々]+)/u).flatMap((part, index) => {
      if (index % 2 === 0) return part === '' ? [] : [part];
      const pairs = Array.from(part.matchAll(/(?=(..))/gu), ([, pair]) => pair ?? '');
      return pairs.length === 0 ? [part] : pairs;
    }),
  );
}

export default defineConfig<ThemeConfig>({
  title: 'Soroe',
  description: ENGLISH.description,
  lang: ENGLISH.lang,
  locales: { root: { label: ENGLISH.label }, ...(await translated()) },
  additionalConfig: await uiSites(),
  base: BASE + channel.path,
  srcDir: docs,
  srcExclude: EXCLUDED,
  cleanUrls: true,
  ignoreDeadLinks: 'localhostLinks',
  lastUpdated: true,
  // 検索には直下だけを出す（同じページがチャンネルの数だけ並ばないように）
  ...(channel.path === '' ? { sitemap: { hostname: SITE } } : {}),
  head: [
    ['link', { rel: 'icon', href: icon }],
    // 日本語の書体。scripts/site.ts がビルドの最後に作る（site:dev には無く、端末のフォントになる）
    ['link', { rel: 'stylesheet', href: `${BASE}${channel.path}${FONT_CSS}` }],
    ['meta', { property: 'og:type', content: 'website' }],
    ...(channel.path === '' ? [] : [NOINDEX]),
  ],
  /** 原文が変わって古くなった訳に印を付ける（テーマがページの上に知らせを出す） */
  async transformPageData({ relativePath }) {
    const translation = translationOf(relativePath);
    if (translation === undefined) return undefined;
    const [source, text] = await Promise.all(
      [translation.source, relativePath].map((page) => readFile(resolve(docs, page), 'utf8')),
    );
    const outdated = !isCurrent(source ?? '', text ?? '');
    return outdated ? { frontmatter: { outdated } } : undefined;
  },
  transformHead({ pageData, assets }) {
    const path = pageData.relativePath.replace(/(?:(^|\/)index)?\.md$/u, '$1');
    // 書体を先に取って、読み込み中に文字の形が変わるのを防ぐ
    const fonts = assets.filter((file) => /soroe-sans\.[\w-]+\.woff2$/u.test(file));
    // 英語のページだけ。404 には、飛ばす先の訳が無い
    const english =
      pageData.relativePath !== '404.md' && translationOf(pageData.relativePath) === undefined;
    const script = firstLanguageScript(BASE + channel.path, Object.keys(LOCALES));
    return [
      ...(english
        ? [['script', {}, script] satisfies [string, Record<string, string>, string]]
        : []),
      ...fonts.map((href): [string, Record<string, string>] => [
        'link',
        { rel: 'preload', href, as: 'font', type: 'font/woff2', crossorigin: '' },
      ]),
      ...(partOf(pageData.relativePath) === 'ui/'
        ? shared('Soroe UI')
        : shared('Soroe', `${RAW}/docs/images/showcase-light.png`)),
      ['link', { rel: 'canonical', href: home + path }],
      ['meta', { property: 'og:title', content: pageData.title }],
      ['meta', { property: 'og:url', content: home + path }],
    ];
  },
  vite: { plugins: [examplesInDev(docs, resolve(import.meta.dirname, 'cache'))] },
  markdown: {
    languageAlias: { svg: 'xml' },
    anchor: { slugify },
    config(md) {
      // VitePress がリンクを読み替える前に、docs/ の外を指すものと例のカタログの行き先を直す
      md.core.ruler.push('soroe-docs', (state) => {
        const page = pagePath(state.env);
        if (page !== undefined) {
          state.tokens = withUi(
            page,
            state.tokens,
            () => (described ??= describeUi()),
            (html) => Object.assign(new state.Token('html_block', '', 0), { content: html }),
          );
        }
        if (translationOf(page ?? '') !== undefined) {
          state.tokens.forEach(({ children }) => {
            joinCjkLines(children ?? []);
          });
        }
        state.tokens
          .flatMap((block) => block.children ?? [])
          .forEach((token) => {
            // `style={{ … }}` のようなコードを Vue の式として読ませない
            if (token.type === 'code_inline') token.attrSet('v-pre', '');
            const href = token.type === 'link_open' ? token.attrGet('href') : null;
            const to =
              typeof href === 'string' && page !== undefined ? siteHref(page, href) : undefined;
            if (to === undefined) return;
            token.attrSet('href', to);
            // 例のカタログはこのサイトのページではないので、サイト内の画面遷移に乗せない
            token.attrSet('target', to.startsWith('/') ? '_self' : '_blank');
          });
      });
    },
  },
  themeConfig: {
    notice: channel.notice,
    nav: nav(ENGLISH),
    sidebar: await readSidebar(docs, ''),
    outline: [2, 3],
    search: {
      provider: 'local',
      options: {
        miniSearch: {
          options: { tokenize },
          searchOptions: { filter: ({ id }: { id: string }) => !/^[^#]*\/ui\//u.test(id) },
        },
        locales: Object.fromEntries(
          Object.entries(LOCALES).map(([code, { search }]) => [code, { translations: search }]),
        ),
      },
    },
    socialLinks: socialLinks('@soroe/soroe'),
    footer: {
      message:
        'Released under the MIT License. Not affiliated with or endorsed by Storybook or Bun.',
    },
  },
});
