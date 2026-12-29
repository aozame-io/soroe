/**
 * サイトの言語。英語（docs/ の直下）が原文で、ほかの言語は docs/<キー>/ に同じ形で置く。
 * 言語を足すときは、ここに 1 つ足して docs/<キー>/ に全ページの訳を置く（手順は docs/_translations.md）。
 *
 * 設定（Bun）と画面（ブラウザ）の両方が読むので、ここには値だけを書く。
 */
import type { DefaultTheme } from 'vitepress';

export type Locale = {
  /** 言語メニューに出す名前 */
  label: string;
  /** `<html lang>` */
  lang: string;
  description: string;
  nav: { docs: string; api: string; examples: string; gallery: string };
  /** トップページの画面写真と、それを押すと始まる紹介の動画 */
  screenshot: { alt: string; watch: string; more: string; open: string };
  /** ギャラリー（docs/gallery.md）のカード */
  gallery: {
    filter: string;
    openSource: string;
    samples: string;
    themes: string;
    unofficial: string;
    /** `{count}` に数が入る */
    stories: string;
    source: string;
    licenses: string;
    empty: string;
  };
  /** npm の正式版でないものを見ているときの断り書き（site/channels.ts） */
  channel: { prerelease: string; unreleased: string; released: string };
  /** 原文が変わったのに訳が追いついていないページの上に出す */
  outdated: { text: string; link: string };
  /** 検索の窓で、言葉の結果と一緒に出す「意味の近いページ」（theme/MeaningResults.ts） */
  near: {
    title: string;
    loading: string;
    /** データ節約の設定の人にだけ出すボタン */
    load: string;
  };
  /** 題名の横の「ページをコピー」と、その横のメニュー（theme/PageCopy.ts） */
  pageCopy: {
    copy: string;
    more: string;
    open: string;
    link: string;
    copied: string;
    refused: string;
  };
  theme: DefaultTheme.Config;
  search: NonNullable<DefaultTheme.LocalSearchOptions['translations']>;
};

export const ENGLISH = {
  label: 'English',
  lang: 'en',
  description:
    'A lightweight, fast UI component catalog that runs on Bun, with the stories you already write for Storybook.',
  nav: { docs: 'Docs', api: 'API', examples: 'Live examples', gallery: 'Gallery' },
  screenshot: {
    alt: "A Soroe catalog: the components in a sidebar, a shop's dashboard with its figures and latest orders in the canvas, and controls to change it below",
    watch: 'Watch the overview (1 min)',
    more: 'More videos',
    open: 'Open this catalog',
  },
  gallery: {
    filter: 'Filter by name',
    openSource: 'Open-source projects',
    samples: 'Soroe examples',
    themes: 'Themes for the catalog UI',
    unofficial: 'Unofficial build',
    stories: '{count} stories',
    source: 'Source',
    licenses: 'Licenses',
    empty: 'No catalog matches.',
  },
  channel: {
    prerelease: 'These pages describe {version}, a prerelease. To install it:',
    unreleased:
      'These pages describe the main branch, which may have features that are not on npm yet.',
    released: 'See the released version',
  },
  near: {
    title: 'Similar in meaning',
    loading: 'Getting ready…',
    load: 'Search by meaning too (downloads 17 MB)',
  },
  pageCopy: {
    copy: 'Copy page',
    more: 'This page as Markdown',
    open: 'Open as Markdown',
    link: 'Copy the link to the Markdown',
    copied: 'Copied',
    refused: 'It could not be copied. Open the page as Markdown and copy it there.',
  },
} satisfies Partial<Locale>;

export const LOCALES: Record<string, Locale> = {
  ja: {
    label: '日本語',
    lang: 'ja',
    description:
      'Bun で動く、軽くて速い UI コンポーネントカタログ。Storybook 向けに書いたストーリーがそのまま使えます。',
    nav: { docs: 'ドキュメント', api: 'API', examples: '実際に動く例', gallery: 'ギャラリー' },
    screenshot: {
      alt: 'Soroe のカタログ。サイドバーにコンポーネント、キャンバスに売上や新しい注文をまとめた店の管理画面、下に値を変えるコントロールが並ぶ',
      watch: '紹介の動画を見る（約 1 分）',
      more: 'ほかの動画も見る',
      open: 'このカタログを開く',
    },
    gallery: {
      filter: '名前で絞り込む',
      openSource: 'オープンソースのプロジェクト',
      samples: 'Soroe の見本',
      themes: 'カタログの画面のテーマ',
      unofficial: '非公式ビルド',
      stories: 'ストーリー {count} 個',
      source: 'ソース',
      licenses: 'ライセンス',
      empty: '当てはまるカタログがありません。',
    },
    channel: {
      prerelease: 'プレリリース {version} のドキュメントです。インストールするには:',
      unreleased:
        '開発中の main ブランチのドキュメントです。まだ npm にない機能が載っていることがあります。',
      released: '公開済みの版を見る',
    },
    outdated: {
      text: 'このページの訳は、英語版の最近の変更にまだ追いついていません。',
      link: '英語版を読む',
    },
    near: {
      title: '意味の近いページ',
      loading: '準備中…',
      load: '意味の近いページも探す（17 MB を読み込みます）',
    },
    pageCopy: {
      copy: 'ページをコピー',
      more: 'このページの Markdown',
      open: 'Markdown で開く',
      link: 'Markdown の URL をコピー',
      copied: 'コピーしました',
      refused: 'コピーできませんでした。Markdown で開いて、そこからコピーしてください。',
    },
    theme: {
      outline: { level: [2, 3], label: 'このページの内容' },
      docFooter: { prev: '前のページ', next: '次のページ' },
      lastUpdated: { text: '最終更新' },
      footer: {
        message:
          'MIT ライセンスで公開しています。Storybook・Bun の公式プロジェクトではなく、提携や推奨もありません。',
      },
      langMenuLabel: '言語を変える',
      returnToTopLabel: 'ページの先頭へ戻る',
      sidebarMenuLabel: 'メニュー',
      darkModeSwitchLabel: '外観',
      lightModeSwitchTitle: 'ライトモードにする',
      darkModeSwitchTitle: 'ダークモードにする',
      skipToContentLabel: '本文へ移動',
      notFound: {
        title: 'ページが見つかりません',
        quote: 'URL が変わったか、ページが無くなった可能性があります。',
        linkLabel: 'トップページへ',
        linkText: 'トップページへ戻る',
      },
    },
    search: {
      button: { buttonText: '検索', buttonAriaLabel: 'ドキュメントを検索' },
      modal: {
        displayDetails: '詳細を表示',
        resetButtonTitle: '検索をリセット',
        backButtonTitle: '検索を閉じる',
        noResultsText: '見つかりませんでした:',
        footer: { selectText: '開く', navigateText: '移動', closeText: '閉じる' },
      },
    },
  },
  zh: {
    label: '简体中文',
    lang: 'zh-CN',
    description: '基于 Bun 的轻量、快速的 UI 组件目录，可直接使用你为 Storybook 编写的故事。',
    nav: { docs: '文档', api: 'API', examples: '在线示例', gallery: '目录展示' },
    screenshot: {
      alt: 'Soroe 的组件目录：侧边栏列出组件，画布中显示汇总销售数据和最新订单的店铺仪表盘，下方是用来修改它的控件',
      watch: '观看介绍视频（约 1 分钟）',
      more: '更多视频',
      open: '打开这个目录',
    },
    gallery: {
      filter: '按名称筛选',
      openSource: '开源项目',
      samples: 'Soroe 示例',
      themes: '目录界面的主题',
      unofficial: '非官方构建',
      stories: '{count} 个故事',
      source: '源代码',
      licenses: '许可证',
      empty: '没有匹配的目录。',
    },
    channel: {
      prerelease: '本文档对应预发布版本 {version}。安装命令：',
      unreleased: '本文档对应开发中的 main 分支，可能包含尚未发布到 npm 的功能。',
      released: '查看已发布的版本',
    },
    outdated: {
      text: '本页译文尚未跟上英文版的最新改动。',
      link: '阅读英文版',
    },
    near: {
      title: '意思相近的页面',
      loading: '准备中…',
      load: '同时按意思搜索（需下载 17 MB）',
    },
    pageCopy: {
      copy: '复制页面',
      more: '本页的 Markdown',
      open: '以 Markdown 打开',
      link: '复制 Markdown 的链接',
      copied: '已复制',
      refused: '无法复制。请以 Markdown 打开本页，再从那里复制。',
    },
    theme: {
      outline: { level: [2, 3], label: '本页内容' },
      docFooter: { prev: '上一页', next: '下一页' },
      lastUpdated: { text: '最后更新' },
      footer: {
        message: '基于 MIT 许可证发布。与 Storybook 和 Bun 没有隶属关系，也未获得其认可。',
      },
      langMenuLabel: '切换语言',
      returnToTopLabel: '回到顶部',
      sidebarMenuLabel: '菜单',
      darkModeSwitchLabel: '外观',
      lightModeSwitchTitle: '切换到浅色模式',
      darkModeSwitchTitle: '切换到深色模式',
      skipToContentLabel: '跳到正文',
      notFound: {
        title: '页面未找到',
        quote: '链接可能已更改，或者页面已被移除。',
        linkLabel: '前往首页',
        linkText: '返回首页',
      },
    },
    search: {
      button: { buttonText: '搜索', buttonAriaLabel: '搜索文档' },
      modal: {
        displayDetails: '显示详情',
        resetButtonTitle: '清除搜索',
        backButtonTitle: '关闭搜索',
        noResultsText: '没有找到结果：',
        footer: { selectText: '打开', navigateText: '移动', closeText: '关闭' },
      },
    },
  },
};

/** `ja/faq.md` → 言語 `ja` と原文 `faq.md`。英語のページなら undefined */
export function translationOf(page: string): { code: string; source: string } | undefined {
  const code = page.split('/', 1)[0] ?? '';
  return Object.hasOwn(LOCALES, code) ? { code, source: page.slice(code.length + 1) } : undefined;
}
