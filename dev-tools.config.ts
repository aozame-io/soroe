/**
 * 自作の検査（npm の @aozame/dev-tools。`dev-tools <名前>`）に渡す、このリポジトリの値。
 * 構成の決まり（`mise run lint:arch`）の考え方と、新しいファイルの置き場所は docs/ARCHITECTURE.md。
 *
 * **`known` は「いま破っている所」の一覧で、増やさない。** 直したら、その行を消す（残っていると lint が落ちる）。
 * 新しいコードが引っかかったら、`known` に足さずに、決まりに合う置き場所か入口を選ぶ。
 */
import type { Architecture, DevToolsConfig } from '@aozame/dev-tools';

type LayerRules = NonNullable<Architecture['layers']>[number];

/** 見るコード。試験・例・ビルド用のスクリプトは、どこからでも読めるので入れない */
const FILES = ['src/**/*.{ts,tsx}', 'packages/*/{src,jsx,drag,draw,page}/**/*.{ts,tsx,js}'];

/**
 * ブラウザーで動く入口。ここから辿れるファイルは、`node:*`・`bun`・`Bun.*` を使わない。
 * サーバー側の処理が 1 つ混ざると、カタログの束（バンドル）に Node の代役が入るか、開いたときに落ちる。
 */
const BROWSER = {
  roots: [
    'src/client/**',
    'src/renderers/**',
    'src/addons/**',
    'packages/ui/{src,jsx,drag,draw,page}/**',
    'packages/icons/src/**',
    'packages/charts/src/**',
    'packages/maps/src/**',
    'packages/markdown/src/**',
    'packages/pdf/src/**',
    'packages/model/src/**',
    'packages/code/src/**',
    'packages/office/src/**',
    'packages/street-map/src/**',
    'packages/diagram/src/**',
    'packages/diagram-app/src/**',
    'packages/addon-*/src/{manager,preview}.ts',
  ],
  known: [],
};

const FORBIDDEN: Architecture['forbidden'] = [
  {
    name: 'preview-manager',
    why: 'プレビュー（iframe の中）は、マネージャー（外枠の画面）のファイルを読まない。両方で使うものは src/client の直下か、話題のフォルダに置く',
    from: ['src/client/preview/**', 'src/client/mdx/**'],
    to: ['src/client/manager/**'],
    known: [],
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
    known: [],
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
    why: 'Soroe UI・アイコン・チャート・地図・Markdown の部品・PDF ビューアー・Excel と Word のビューアー・図のエディターは、Soroe の外でも使う部品。本体やアドオンを読まない',
    from: [
      'packages/ui/**',
      'packages/icons/**',
      'packages/charts/**',
      'packages/maps/**',
      'packages/markdown/**',
      'packages/pdf/**',
      'packages/model/**',
      'packages/code/**',
      'packages/office/**',
      'packages/street-map/**',
      'packages/diagram/**',
      'packages/diagram-app/**',
    ],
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
const LAYERS: LayerRules = {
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
    'client/controls',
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
    'figma',
    'build',
    'saveStory',
    'runner',
    'testWidget',
    'tools',
    'dev',
    'skills',
    'cli',
  ],
  known: [],
  // アドオンの決まり（shared.ts）は、本体とアドオンの約束。どの層からも読める
  shared: ['src/addons/*/shared.ts'],
  // 別のプロセスで起こす入口（dev サーバーのプラグイン、ビルドのワーカー）。設定を自分で読む
  entries: ['src/vite/servePlugin.ts', 'src/vite/workerBuild.ts'],
};

/**
 * 1 つのフォルダに直に置くファイルの数。増えたら、話題ごとのフォルダに分ける。
 * `over` は、いま上限を超えているフォルダの天井（開いている PR が足す分まで）。**下げるだけで、上げない。**
 */
const BUDGETS = {
  base: ['src', 'src/**'],
  max: 40,
  over: {
    'src/client/preview': 54,
  },
};

/** 置いてはいけない場所。試験は、`src/` と同じ話題のフォルダに入れる（直下は、試験どうしで使う補助だけ） */
const PLACES = [
  {
    files: ['tests/*.test.{ts,tsx}'],
    why: '試験は tests/ の直下に置かない。話題のフォルダ（tests/manager・tests/dev など。表は docs/ARCHITECTURE.md）に入れる',
  },
];

/** 試験のフォルダ（fixtures の中は数えない）に直に置くファイルの数 */
const TEST_BUDGETS = { base: ['tests', 'tests/*', 'tests/*/*'], max: 45, over: {} };

const STYLED = ['src', 'packages/ui/src', 'packages/ui/jsx'];

export default {
  architecture: {
    code: FILES,
    doc: 'docs/ARCHITECTURE.md',
    browser: BROWSER,
    cycles: true,
    forbidden: FORBIDDEN,
    layers: [LAYERS],
    folders: [
      { files: ['src/**/*'], ...BUDGETS },
      { files: ['tests/**/*'], except: ['tests/fixtures/**'], ...TEST_BUDGETS },
    ],
    places: PLACES,
  },
  cssModules: {
    styles: STYLED.map((dir) => `${dir}/**/*.module.css`),
    code: STYLED.map((dir) => `${dir}/**/*.{ts,tsx}`),
  },
  coverage: {
    files: [
      'src/**/*.{ts,tsx}',
      'bin/**/*.js',
      'packages/*/src/**/*.{ts,tsx,js}',
      'packages/ui/{jsx,drag,draw,page,picture}/**/*.{ts,tsx}',
    ],
    // bun test では数えられないもの。
    // - bin/cli.js: npm の入口。bun を探して src/cli.ts を起こすだけで、Node で動く（tests/install.ts が試す）
    // - packages/addon-a11y/src/index.ts: runAxe（src/run.ts。数えている）を渡すだけの 1 行
    // - runtime.*・iconNames.library.ts: フレームワークごとに違う数行の名前。固めた形の試験（各パッケージの tests/）が、
    //   カバレッジの届かない Chrome か別のプロセスで動かす
    except: [
      'bin/cli.js',
      'packages/addon-a11y/src/index.ts',
      'packages/{charts,pdf,model,code,office,street-map,diagram,icons,maps,markdown}/src/runtime.{hono,preact,react}.ts',
      'packages/ui/jsx/iconNames.library.ts',
      'packages/ui/jsx/runtime.{hono,preact,react}.ts',
    ],
  },
  // ほかのリポジトリと同じ決まり（`mise run lint:conventions`）。`except` は、理由の無いものを足さない
  conventions: {
    ruleTests: [
      {
        files: ['packages/eslint-plugin/src/rules/*.js'],
        tests: ['packages/eslint-plugin/tests/*.test.ts'],
      },
    ],
    except: [
      {
        rule: 'dependencies',
        file: 'packages/eslint-plugin/package.json',
        name: 'eslint',
        why: 'ESLint のプラグインを配っているので、本物の ESLint で動くかを試験する。このリポジトリの lint には使わない',
      },
      {
        rule: 'dependencies',
        file: 'packages/eslint-plugin/package.json',
        name: 'oxlint',
        why: '同じプラグインが oxlint の jsPlugins でも動くかを試験する。このリポジトリの lint には使わない',
      },
      {
        rule: 'dependencies',
        file: 'tests/fixtures/typecheck/react/package.json',
        name: 'eslint',
        why: 'プラグインを入れた人の eslint.config.ts が型検査を通るかを見るための、使う側の例',
      },
      {
        rule: 'lint',
        file: 'tests/fixtures/typecheck/react/eslint.config.ts',
        why: 'プラグインを入れた人の eslint.config.ts が型検査を通るかを見るための、使う側の例',
      },
      {
        rule: 'loops',
        file: 'oxlint-suppressions.json',
        why: '残りは図のエディターとグラフ。別のリポジトリに移ったので、ここでは書き換えない。数は減らすだけで、増やさない',
      },
    ],
  },
  move: { aliases: { '#internal/': 'src/' }, except: ['vendor/**'] },
} satisfies DevToolsConfig;
