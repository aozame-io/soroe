/**
 * 構成の決まりの中身（`mise run lint:arch`）。考え方と、新しいファイルの置き場所は docs/ARCHITECTURE.md。
 *
 * **`known` は「いま破っている所」の一覧で、増やさない。** 直したら、その行を消す（残っていると lint が落ちる）。
 * 新しいコードが引っかかったら、`known` に足さずに、決まりに合う置き場所か入口を選ぶ。
 */
import type { Forbidden, Layers } from './rules';

/** 見るコード。試験・例・ビルド用のスクリプトは、どこからでも読めるので入れない */
export const FILES = ['src/**/*.{ts,tsx}', 'packages/*/{src,jsx}/**/*.{ts,tsx,js}'];

/**
 * ブラウザーで動く入口。ここから辿れるファイルは、`node:*`・`bun`・`Bun.*` を使わない。
 * サーバー側の処理が 1 つ混ざると、カタログの束（バンドル）に Node の代役が入るか、開いたときに落ちる。
 */
export const BROWSER = {
  roots: [
    'src/client/**',
    'src/renderers/**',
    'src/addons/**',
    'packages/ui/{src,jsx}/**',
    'packages/icons/src/**',
    'packages/addon-*/src/{manager,preview}.ts',
  ],
  known: [],
};

/** ファイルどうしの import の輪。無い状態を保つ */
export const CYCLES: string[] = [];

export const FORBIDDEN: Forbidden[] = [
  {
    name: 'preview-manager',
    why: 'プレビュー（iframe の中）は、マネージャー（外枠の画面）のファイルを読まない。両方で使うものは src/client の直下か、話題のフォルダに置く',
    from: ['src/client/preview/**', 'src/client/mdx/**'],
    to: ['src/client/manager/**'],
    known: ['src/client/preview/docsControls.ts -> src/client/manager/controls.ts'],
  },
  {
    name: 'manager-preview',
    why: 'マネージャー（外枠の画面）は、プレビュー（iframe の中）のファイルを読まない。両方で使うものは src/client の直下か、話題のフォルダに置く',
    from: ['src/client/manager/**'],
    to: ['src/client/preview/**', 'src/client/mdx/**'],
    known: ['src/client/manager/main.ts -> src/client/preview/loader.ts'],
  },
  {
    name: 'server-client',
    why: 'サーバー側（Node・Bun の API を使うファイル）は、画面のファイル（src/client）を読まない。両方が使う名前や型は、画面の外の小さいファイルに出す',
    from: ['src/**'],
    to: ['src/client/**'],
    fromServer: true,
    known: [
      'src/indexer/storyHot.ts -> src/client/preview/hot.ts',
      'src/indexer/storySources.ts -> src/client/preview/storySources.ts',
    ],
  },
  {
    name: 'core-addons',
    why: '本体が同梱のアドオン（src/addons/<名前>）から読んでよいのは、そのアドオンの shared.ts（本体と分け合う名前と型）だけ。画面や動きは、アドオンが本体に登録する',
    from: ['src/**'],
    exceptFrom: ['src/addons/**'],
    to: ['src/addons/**'],
    exceptTo: ['src/addons/*/shared.ts'],
    known: [],
  },
  {
    name: 'addons-internals',
    why: '同梱のアドオンは、公開の入口（src/manager.ts・src/previewApi.ts など src の直下）から読む。画面の中のファイルで読んでよいのは exceptTo の部品だけ。ほかが要るなら、入口に足す',
    from: ['src/addons/**'],
    to: ['src/client/manager/**', 'src/client/preview/**', 'src/client/mdx/**'],
    // 同梱のアドオンがいま使っている、画面の中の部品。増やさず、入口（src の直下）に寄せていく
    exceptTo: [
      'src/client/manager/{ui,store,state,registry,storyOnly,componentChoices,modeLabel}.ts',
      'src/story/hub.ts',
      'src/client/mdx/{jsx-runtime,scope}.ts',
    ],
    known: [],
  },
  {
    name: 'renderers',
    why: 'レンダラーは、ストーリーを 1 つ描くだけの薄い層。画面・メタフレームワーク・アドオンを読まない',
    from: ['src/renderers/**'],
    to: ['src/client/**', 'src/frameworks/**', 'src/addons/**'],
    known: [],
  },
  {
    name: 'design-system',
    why: 'Soroe UI とアイコンは、Soroe の外でも使う部品。本体やアドオンを読まない',
    from: ['packages/ui/**', 'packages/icons/**'],
    to: ['src/**', 'packages/addon-*/**', 'packages/eslint-plugin/**'],
    known: [],
  },
  {
    name: 'packages-core',
    why: '別のパッケージとして出すものは、本体を公開の入口（`@soroe/soroe/...`）から読む。src/ をパスで読まない',
    from: ['packages/**'],
    to: ['src/**'],
    allowSpec: /^@soroe\/soroe(?:\/|$)/u,
    known: [],
  },
  {
    name: 'core-packages',
    why: '本体は、packages/ を package.json の imports の別名（`#ui`・`#icons` など）から読む。相対パスで読むと、置き場所を変えられない',
    from: ['src/**'],
    to: ['packages/**'],
    allowSpec: /^#/u,
    known: [],
  },
];

/**
 * src/ の層。**フォルダは、自分より前に書いたフォルダだけを import する**（`import type` は数えない）。
 * src/ に直に置いたファイル（公開の入口と types・guards・log など）は層に入らず、どこからでも読める。
 *
 * 大きく 4 段ある: 土台（どちら側でも動く、小さい部品）→ ストーリーを動かす仕組み → 画面 →
 * サーバー側（索引・設定・ビルド・試験・dev・CLI）。新しいフォルダは、読む相手より後ろに足す。
 * `known` は、いま上の層を読んでいる所。読まれる部品を下へ移して減らす。
 */
export const LAYERS: Layers = {
  base: 'src',
  nested: ['client'],
  order: [
    // 土台: Node も DOM も使わない
    'csf',
    'status',
    'request',
    'testing',
    'mocking',
    'bundler',
    'options',
    'client/locales',
    'client',
    // ストーリーを組み立てて動かす
    'docgen',
    'story',
    'svelteCsf',
    'angular',
    'renderers',
    'search',
    'project',
    'indexer',
    // 画面
    'client/mdx',
    'client/preview',
    'client/manager',
    'addons',
    'compat',
    // コンパイルとフレームワーク
    'styles',
    'plugins',
    'frameworks',
    'vite',
    // サーバー側の機能
    'coverage',
    'manifest',
    'visual',
    'config',
    'review',
    'build',
    'saveStory',
    'runner',
    'testWidget',
    'tools',
    'dev',
    'skills',
    'cli',
  ],
  known: [
    // 本体がテーマ・言語・表示環境のアドオンの決まり（shared.ts）を読んでいる
    'client/manager -> addons',
    'client/preview -> addons',
    // 試験の状態の形（testWidget/state.ts）を画面も使う
    'client/manager -> testWidget',
    // ドキュメントの部品が、MDX の側と preview の側で互いに読んでいる
    'client/mdx -> client/preview',
    // Controls の表を、ドキュメントのページがマネージャーから借りている
    'client/preview -> client/manager',
    // ストーリーを動かす仕組みが、preview の中の注釈の束ね方を読んでいる
    'story -> client/preview',
    // 生成するコードと画面で分け合う名前が、画面の側にある
    'indexer -> client/preview',
    // Angular のフォルダに、描画の部品と、スタイルをコンパイルするサーバー側の部品（resources.ts）が同居している
    'angular -> styles',
    // MDX の変換がアドオンの解決を読んでいる
    'indexer -> config',
    'config -> tools',
    'vite -> config',
    'build -> tools',
    'review -> tools',
    'testWidget -> dev',
    'tools -> dev',
  ],
};

/**
 * 1 つのフォルダに直に置くファイルの数。増えたら、話題ごとのフォルダに分ける。
 * `over` は、いま上限を超えているフォルダの天井（開いている PR が足す分まで）。**下げるだけで、上げない。**
 */
export const BUDGETS = {
  base: ['src', 'src/**'],
  max: 40,
  over: {
    'src/client/manager': 155,
    'src/client/preview': 54,
  },
};
