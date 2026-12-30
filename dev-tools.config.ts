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
const FILES = ['src/**/*.{ts,tsx}', 'packages/*/src/**/*.{ts,tsx,js}'];

/**
 * ブラウザーで動く入口。ここから辿れるファイルは、`node:*`・`bun`・`Bun.*` を使わない。
 * サーバー側の処理が 1 つ混ざると、カタログの束（バンドル）に Node の代役が入るか、開いたときに落ちる。
 */
const BROWSER = {
  roots: ['src/ui/**', 'src/story/renderers/**', 'packages/addon-*/src/{manager,preview}.ts'],
  known: [],
};

const FORBIDDEN: Architecture['forbidden'] = [
  {
    name: 'ui-bun',
    why: 'src/ui（画面）は、Bun の側（src/compile・src/server）を読まない。両方で使うものは src/shared か src/story に置く',
    from: ['src/ui/**'],
    to: ['src/compile/**', 'src/server/**'],
    known: [],
  },
  {
    name: 'bun-ui',
    why: 'Bun の側（src/compile・src/server）は、画面のファイル（src/ui）を読まない。両方が使う名前や型は src/shared に出す。アドオンの shared.ts は、本体とアドオンの約束なので読んでよい',
    from: ['src/compile/**', 'src/server/**'],
    to: ['src/ui/**'],
    exceptTo: ['src/ui/addons/*/shared.ts'],
    known: [],
  },
  {
    name: 'server-ui',
    why: '公開の入口（src の直下）と src/shared・src/story のうち、Node・Bun の API を使うファイルは、画面のファイル（src/ui）を読まない。両方が使う名前や型は src/shared に出す',
    from: ['src/*.ts', 'src/shared/**', 'src/story/**'],
    to: ['src/ui/**'],
    exceptTo: ['src/ui/addons/*/shared.ts'],
    fromServer: true,
    known: [],
  },
  {
    name: 'preview-manager',
    why: 'プレビュー（iframe の中）は、マネージャー（外枠の画面）のファイルを読まない。両方で使うものは src/ui/common に置く',
    from: ['src/ui/preview/**', 'src/ui/mdx/**'],
    to: ['src/ui/manager/**'],
    known: [],
  },
  {
    name: 'manager-preview',
    why: 'マネージャー（外枠の画面）は、プレビュー（iframe の中）のファイルを読まない。両方で使うものは src/ui/common に置く',
    from: ['src/ui/manager/**'],
    to: ['src/ui/preview/**', 'src/ui/mdx/**'],
    known: ['src/ui/manager/main.ts -> src/ui/preview/loader.ts'],
  },
  {
    name: 'core-addons',
    why: '本体が同梱のアドオン（src/ui/addons/<名前>）から読んでよいのは、そのアドオンの shared.ts（本体と分け合う名前と型）だけ。画面や動きは、アドオンが本体に登録する',
    from: ['src/**'],
    exceptFrom: ['src/ui/addons/**'],
    to: ['src/ui/addons/**'],
    exceptTo: ['src/ui/addons/*/shared.ts'],
    known: [],
  },
  {
    name: 'addons-internals',
    why: '同梱のアドオンは、公開の入口（src/manager.ts・src/previewApi.ts など src の直下）から読む。画面の中のファイルで読んでよいのは exceptTo の部品だけ。ほかが要るなら、入口に足す',
    from: ['src/ui/addons/**'],
    to: ['src/ui/manager/**', 'src/ui/preview/**', 'src/ui/mdx/**'],
    // 同梱のアドオンがいま使っている、画面の中の部品。増やさず、入口（src の直下）に寄せていく
    exceptTo: [
      'src/ui/manager/{ui,state,registry,storyOnly,componentChoices,modeLabel}.ts',
      'src/ui/mdx/{jsx-runtime,scope}.ts',
    ],
    known: [],
  },
  {
    name: 'renderers',
    why: 'レンダラーは、ストーリーを 1 つ描くだけの薄い層。画面・メタフレームワーク・アドオンを読まない',
    from: ['src/story/renderers/**'],
    to: ['src/ui/**', 'src/compile/**', 'src/server/**'],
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
    why: '本体は、別に配るパッケージ（packages/）を相対パスで読まない。npm で入れた人の手元では、別の場所にある',
    from: ['src/**'],
    to: ['packages/**'],
    known: [],
  },
];

/** アドオンの決まり（shared.ts）は、本体とアドオンの約束。どの層からも読める */
const SHARED = ['src/ui/addons/*/shared.ts'];
/** 別のプロセスで起こす入口（dev サーバーのプラグイン、ビルドのワーカー）。設定を自分で読む */
const ENTRIES = ['src/compile/vite/servePlugin.ts', 'src/compile/vite/workerBuild.ts'];

/** 段の中の並び。**フォルダは、同じ段の中では自分より前に書いたフォルダだけを import する** */
const within = (tier: string, order: string[]): LayerRules => ({
  base: `src/${tier}`,
  order,
  known: [],
  shared: SHARED,
  entries: ENTRIES,
});

/**
 * src/ の層。**上の層が下の層を読む。逆は読まない**（`import type` は数えない）。1 つめが 5 つの段で、残りが段の中。
 * src/ に直に置いたファイル（公開の入口）は層に入らず、どの段も読める。
 *
 * 新しいフォルダは、動く場所で段を選び、読む相手より後ろに足す。`known` は、いま上の層を読んでいる所で、増やさない。
 */
const LAYERS: LayerRules[] = [
  {
    base: 'src',
    order: ['shared', 'story', 'ui', 'compile', 'server'],
    known: [],
    shared: SHARED,
    entries: ENTRIES,
  },
  within('shared', [
    'model',
    'csf',
    'docgen',
    'status',
    'channel',
    'request',
    'viewport',
    'options',
    'published',
    'search',
  ]),
  within('story', ['testing', 'mocking', 'run', 'svelteCsf', 'angular', 'renderers']),
  within('ui', ['locales', 'common', 'controls', 'mdx', 'preview', 'manager', 'addons', 'compat']),
  within('compile', [
    'mocking',
    'bundler',
    'docgen',
    'svelteCsf',
    'angular',
    'indexer',
    'styles',
    'compat',
    'plugins',
    'frameworks',
    'vite',
  ]),
  within('server', [
    'request',
    'status',
    'project',
    'coverage',
    'manifest',
    'visual',
    'config',
    'review',
    'build',
    'runner',
    'testWidget',
    'tools',
    'dev',
    'skills',
    'cli',
  ]),
];

/**
 * 1 つのフォルダに直に置くファイルの数。増えたら、話題ごとのフォルダに分ける。
 * `over` は、いま上限を超えているフォルダの天井（開いている PR が足す分まで）。**下げるだけで、上げない。**
 */
const BUDGETS = {
  base: ['src', 'src/**'],
  max: 40,
  over: {
    'src/ui/preview': 54,
  },
};

/** 置いてはいけない場所 */
const PLACES = [
  {
    files: ['src/{story,ui,compile,server}/*.{ts,tsx,css}'],
    why: '段の直下にはファイルを置かない（shared の types・guards・log・timeout・ownPaths だけは直下）。話題のフォルダ（表は docs/ARCHITECTURE.md）に入れる',
  },
  {
    files: ['tests/*'],
    why: 'tests/ の直下にはファイルを置かない。試験は話題のフォルダ、試験どうしで使う補助は tests/support、mise から起こす確かめは tests/checks（表は docs/ARCHITECTURE.md）',
  },
  {
    files: ['scripts/!(site|vendor).ts'],
    why: 'scripts/ の直下には、ほかの commit の作業ツリーでも同じパスで起こす site.ts と vendor.ts だけを置く。ほかは話題のフォルダ（表は docs/ARCHITECTURE.md）に入れる',
  },
];

/** 試験のフォルダ（fixtures の中は数えない）に直に置くファイルの数 */
const TEST_BUDGETS = { base: ['tests', 'tests/*', 'tests/*/*'], max: 45, over: {} };

export default {
  architecture: {
    code: FILES,
    doc: 'docs/ARCHITECTURE.md',
    browser: BROWSER,
    cycles: true,
    forbidden: FORBIDDEN,
    layers: LAYERS,
    folders: [
      { files: ['src/**/*'], ...BUDGETS },
      { files: ['tests/**/*'], except: ['tests/fixtures/**'], ...TEST_BUDGETS },
    ],
    places: PLACES,
  },
  cssModules: {
    styles: ['src/**/*.module.css'],
    code: ['src/**/*.{ts,tsx}'],
  },
  coverage: {
    files: ['src/**/*.{ts,tsx}', 'bin/**/*.js', 'packages/*/src/**/*.{ts,tsx,js}'],
    // bun test では数えられないもの。
    // - bin/cli.js: npm の入口。bun を探して src/cli.ts を起こすだけで、Node で動く（tests/checks/install.ts が試す）
    // - packages/addon-a11y/src/index.ts: runAxe（src/run.ts。数えている）を渡すだけの 1 行
    except: ['bin/cli.js', 'packages/addon-a11y/src/index.ts'],
  },
  // ほかのリポジトリと同じ決まり（`mise run lint:conventions`）。`except` は、理由の無いものを足さない
  conventions: {
    // 書かないと、ライセンスを見ない（0.1.7 から）
    license: 'MIT',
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
    ],
  },
  move: { aliases: { '#internal/': 'src/' }, except: ['vendor/**'] },
} satisfies DevToolsConfig;
