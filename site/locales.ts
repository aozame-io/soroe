/**
 * サイトの言語。英語（docs/ の直下）が原文で、ほかの言語は docs/<キー>/ に同じ形で置く。
 * 言語を足すときは、ここに 1 つ足して docs/<キー>/ に全ページの訳を置く（手順は docs/_translations.md）。
 *
 * 設定（Bun）と画面（ブラウザ）の両方が読むので、ここには値だけを書く。
 */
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
  /** 下の端の断り書き */
  footer: string;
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
  footer: 'Released under the MIT License. Not affiliated with or endorsed by Storybook or Bun.',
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
    footer:
      'MIT ライセンスで公開しています。Storybook・Bun の公式プロジェクトではなく、提携や推奨もありません。',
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
    footer: '基于 MIT 许可证发布。与 Storybook 和 Bun 没有隶属关系，也未获得其认可。',
  },
};

/** `ja/faq.md` → 言語 `ja` と原文 `faq.md`。英語のページなら undefined */
export function translationOf(page: string): { code: string; source: string } | undefined {
  const code = page.split('/', 1)[0] ?? '';
  return Object.hasOwn(LOCALES, code) ? { code, source: page.slice(code.length + 1) } : undefined;
}
