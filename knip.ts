/**
 * 未使用のファイル・export・依存を見る knip の設定（`mise run lint:unused`）。
 *
 * **入口を手で書いているのは、タスクの入口が mise.toml だけだから。** package.json に
 * scripts が無いので、mise から起こすスクリプトや、生成したコードからしか読まれないファイルは
 * 素の knip には「未使用」に見える。増やすときは、なぜ knip から見えないのかを横に書くこと。
 * 要らなくなった入口や ignore は `--treat-config-hints-as-errors` で knip 自身が落とす。
 */
import shared from '@aozame/dev-tools/knip';
import type { KnipConfig } from 'knip';

export default {
  ...shared,
  // package.json の imports（`#internal/*`）は src/ownPaths.ts の ownPath() に渡す文字列で使う。
  // knip は import 文と import.meta.resolve の直書きしか追わないので「未使用」に見える
  // （使われているかは tests/repo/ownPaths.test.ts が src の全 `#internal/...` を解決して確かめる）
  // packages/ui・packages/charts・packages/maps・packages/markdown・packages/pdf・packages/model・packages/code・packages/office・packages/street-map・packages/diagram の `#jsx/*` は、JSX の変換が作る import だけが使う
  ignoreIssues: {
    'package.json': ['subpaths'],
    'packages/ui/package.json': ['subpaths'],
    'packages/charts/package.json': ['subpaths'],
    'packages/maps/package.json': ['subpaths'],
    'packages/markdown/package.json': ['subpaths'],
    'packages/pdf/package.json': ['subpaths'],
    'packages/model/package.json': ['subpaths'],
    'packages/code/package.json': ['subpaths'],
    'packages/office/package.json': ['subpaths'],
    'packages/street-map/package.json': ['subpaths'],
    'packages/diagram/package.json': ['subpaths'],
    'packages/diagram-app/package.json': ['subpaths'],
    'packages/ui-catalog/package.json': ['subpaths'],
  },
  workspaces: {
    // 本体（soroe）
    '.': {
      entry: [
        // CLI（package.json の bin）と公開する入口（exports）は knip が自分で見つける。
        // 下の 2 つは、dev/build が実行時に作る preview の入口とブラウザ用の束ね先からだけ読まれる
        'src/client/preview/runtime.ts',
        'src/client/manager/main.ts',
        // `build --mcp cloudflare` が束ねる関数。src/build/edge.ts が作る入口からだけ読まれる
        'src/tools/edge/cloudflare.ts',
        // Angular: プリセット（設定がパスで渡す）と、プラグインが変換結果の末尾に足す import の先
        'src/angular/{preset,reflect}.ts',
        // Angular の例のスタイル。部品の styleUrl・angular.json の styles・Sass の includePaths から読まれる（import 文は無い）
        'examples/angular/src/**/*.{css,scss}',
        // *.stories.svelte を変換した結果（src/svelteCsf/compile.ts）から読まれる
        'src/svelteCsf/runtime.ts',
        // 例のカタログ。設定ファイルと preview は CLI が実行時にパスで読む
        'examples/*/soroe.config.ts',
        'examples/*/.soroe/preview.tsx',
        'examples/*/.soroe/manager.ts',
        'examples/*/{src,app}/**/*.stories.{ts,tsx,svelte}',
        // 実アプリ風のカタログ（mise の test:apps）。フレームワークごとの置き場が 1 段深いだけで、読まれ方は上と同じ
        'examples/apps/*/soroe.config.ts',
        'examples/apps/*/.soroe/preview.{ts,tsx}',
        'examples/apps/*/src/**/*.stories.{ts,tsx}',
        // 画面のテーマを作り込んだ例。置き場が 1 段深いだけで、読まれ方は上と同じ。CSS は preview と soroe.config.ts の managerHead から読まれる
        'examples/themes/*/soroe.config.ts',
        'examples/themes/*/.soroe/{preview.tsx,manager.ts}',
        'examples/themes/*/{brand.css,public/manager.css}',
        // 組み込みアドオンの manager / preview 側。設定（src/config/addonResolve.ts）がパスで渡し、生成した入口から読まれる
        'src/addons/*/{manager,preview}.ts',
        'examples/*/addons/*/{manager,preview}.ts',
        // React 互換モード（managerMode: 'react'）で、src/compat/plugin.ts が storybook/* の import をパスで差し替える先。
        // export は Storybook の同名モジュールの API
        'src/compat/{managerApi,theming,components,csf}.ts',
        // 例の bunfig.toml の [test] preload からだけ読まれる（bun test で happy-dom を入れる）
        'examples/happydom.ts',
        // MDX の docs ページ（docs の glob で CLI が見つける）と、その変換結果が絶対パスで読む JSX ランタイム
        'examples/**/*.mdx',
        'src/client/mdx/jsx-runtime.ts',
        // モジュールモック。dev が生成する bunfig の plugins から読まれる plugin と、import を差し替える先の __mocks__
        'src/mocking/servePlugin.ts',
        // Vite の設定。dev が生成する bunfig の plugins から読まれる plugin と、別プロセスで起こす worker の束ね役
        'src/vite/servePlugin.ts',
        'src/vite/workerBuild.ts',
        'examples/**/__mocks__/*.{ts,tsx}',
        // mise の test:coverage タスクから直接実行する
        'scripts/*.ts',
        // scripts/vendor.ts が vendor/ に束ねる入口（パスで渡す）。同梱するライブラリはここからだけ読む
        'scripts/vendor/*.ts',
        // 試験が一時プロジェクトの入口から絶対パスで読む
        'tests/fixtures/**/*.ts',
        // 自分の node_modules を入れて動かすプロジェクト（mise の test:vite）。依存はここには無い
        '!tests/fixtures/vite-project/**',
        // 同じく、本物の Next.js / SvelteKit を入れて動かすプロジェクト（mise の test:next・test:kit）
        '!tests/fixtures/next-project/**',
        '!tests/fixtures/sveltekit-project/**',
        '!tests/fixtures/astro-project/**',
        // 公開する形のパッケージを入れて、使う側の tsc で見るプロジェクト（mise の test:types）。依存は試験が置く
        '!tests/fixtures/typecheck/**',
        // docgen の試験が node_modules に写して読むパッケージ
        'tests/fixtures/docgen-package/**',
        // メタフレームワークの対応。プリセットがレンダラーをパスで指し、プラグインが next/* や $app/* を
        // モックのファイルに差し替える（どちらも実行時にパスで読まれる）。モックの export は元のパッケージの API
        'src/frameworks/*/{renderer,preset,preview,jsxRuntime}.{ts,tsx}',
        // 設定を待って読むために、別のプロセスで起こす（ownPath でパスを渡す）
        'src/frameworks/{nextjs/readConfig,nuxt/readNuxt,sveltekit/readEnv}.ts',
        // nuxt が入っているプロジェクトで使うレンダラーと、Nuxt の生成物に足すルーターの設定（どちらもパスで渡す）
        'src/frameworks/nuxt/app/{renderer,routerOptions}.ts',
        // dev が生成する bunfig の plugins からパスで読まれる
        'src/styles/plugin.ts',
        'src/frameworks/astro/renderers/*.{ts,tsx}',
        'src/frameworks/*/mocks/*.{ts,tsx}',
        // Nuxt は composables・utils・components を import なしで使う（自動インポート）。
        // SvelteKit の例は svelte.config.js の kit.alias（$ui）から読む
        'examples/nuxt/app/{composables,utils,components}/**/*.{ts,vue}',
        'examples/sveltekit/src/lib/components/*.svelte',
        // 試験の抜けを見る道具（CLAUDE.md）。計測の bench/ のうち、ここの依存を使うのはこれだけ
        'bench/mutation/mutate.ts',
        // E2E の spec。設定（e2e/playwright.config.ts）は knip が見つけるが、testDir の中までは追わない
        'e2e/*.spec.ts',
        // 録画をまとめる reporter（設定に名前で書いてある。test:e2e:record）
        'e2e/recording.ts',
        // 読み上げの試験（設定は e2e/screenReader/playwright.config.ts）と、mise とその設定が起こすスクリプト
        'e2e/screenReader/playwright.config.ts',
        'e2e/screenReader/*.sr.ts',
        'e2e/screenReader/{install,run,serve}.ts',
        // E2E 専用のカタログ（CLI が読む。hmr は e2e/.hmr に写してから）
        'e2e/fixtures/*/soroe.config.ts',
        'e2e/fixtures/*/.soroe/{manager,preview}.{ts,tsx}',
        'e2e/fixtures/*/src/**/*.stories.{ts,tsx}',
        'e2e/fixtures/*/src/**/*.mdx',
      ],
      // 例の bunfig.toml に書く Tailwind のプラグインと、
      // .astro の中のアイランドをサーバーで描くときに名前で動的 import する Astro の React インテグレーション
      // axe-core は packages/addon-a11y の依存。e2e/accessibility.spec.ts が同じものを読む
      // @fontsource-variable/* は examples/themes の soroe.config.ts が staticDirs にパスで書くウェブフォント
      ignoreDependencies: [
        'bun-plugin-tailwind',
        '@astrojs/react',
        'vue-router',
        'axe-core',
        /^@fontsource-variable\//u,
      ],
      // SvelteKit の例の $app/*・$env/*・kit.alias（$ui）と Nuxt の例の #components は、例の bunfig.toml のプラグインが解決する。
      // #app/*・#build/* と vue-router は、利用者のプロジェクトの Nuxt が持つ（型は types/nuxt.d.ts）
      ignoreUnresolved: [/^\$(?:app|env|ui)\//u, '#components', /^#(?:app|build)\//u],
      // .vue / .svelte は knip に組み込みのコンパイラで読む（例の中の import をたどるため）
      project: [
        'src/**/*.{ts,tsx,astro}',
        'tests/**/*.ts',
        'e2e/**/*.{ts,tsx,mdx}',
        'scripts/**/*.ts',
        'examples/**/*.{ts,tsx,vue,svelte,mdx,astro,css,scss,sass,less,styl,stylus}',
        '!tests/fixtures/vite-project/**',
        '!tests/fixtures/next-project/**',
        '!tests/fixtures/sveltekit-project/**',
        '!tests/fixtures/astro-project/**',
        '!tests/fixtures/typecheck/**',
      ],
    },
    // ドキュメントサイト。設定とテーマは knip の VitePress の対応が見つけ、残りは scripts/site.ts から読む
    // *.data.ts の default export は、VitePress が data loader として読む
    site: { entry: ['.vitepress/theme/*.data.ts'] },
    // a11y アドオン。preview は soroe が addons の名前から `<name>/preview` を解決して読む（exports にある）
    'packages/addon-a11y': {},
    // Baseline アドオン。preset・preview・manager は soroe が addons の名前から解決して読む（exports にある）
    // soroe は使う側が入れている（peerDependencies）
    'packages/addon-baseline': { ignoreDependencies: ['@soroe/soroe'] },
    // 画面を組み立てるアドオン。screen.ts は、preset が書くストーリーのファイルがパスで読む
    'packages/addon-compose': { entry: ['src/screen.ts'], ignoreDependencies: ['@soroe/soroe'] },
    // 画面遷移図のアドオン。page.ts は、preset が書くストーリーのファイルがパスで読む
    'packages/addon-flow': { entry: ['src/page.ts'], ignoreDependencies: ['@soroe/soroe'] },
    // スライドのアドオン。preview は soroe が addons の名前から `<name>/preview` を解決して読む（exports にある）
    'packages/addon-slides': { ignoreDependencies: ['@soroe/soroe'] },
    // MDX アドオン。preset は soroe が addons の名前から `<name>/preset` を解決して読む（exports にある）
    'packages/addon-mdx': {},
    // デザインシステム。src は本体の画面が使う部品なので、外から使う入口は index.ts だけ
    'packages/ui': {
      // jsx/ は build.ts がパスで読み、tests/fixtures は jsx.test.ts がパスで束ねる
      entry: [
        'build.ts',
        'jsx/runtime.*.ts',
        'types.ts',
        'tests/fixtures/*.ts',
        // pack.test.ts がほかの場所に写して、利用者のアプリとして束ねる
        'tests/fixtures/reactApp/main.tsx',
      ],
      project: ['**/*.{ts,tsx}'],
    },
    // そのカタログ。設定・preview・ストーリー・MDX は CLI が実行時にパスで読み、プラグインは bunfig.toml から読まれる
    'packages/ui-catalog': {
      entry: [
        '**/soroe.config.ts',
        '**/.soroe/{manager,preview}.ts',
        '**/stories/**/*.stories.{ts,tsx}',
        '**/docs/*.mdx',
        // react/reactPlugin.ts と hono/honoPlugin.ts が JSX の import を、パスで差し替える先
        '{react,hono}/jsxRuntime.ts',
        '{preactPlugin,react/reactPlugin,hono/honoPlugin}.ts',
        '**/runtime*.ts',
      ],
      // soroe.config.ts の addons に、名前で書く
      ignoreDependencies: ['@soroe/addon-a11y', '@soroe/addon-mdx'],
      project: ['**/*.{ts,tsx}'],
    },
    // アイコン。pack.ts が src/all.ts をフレームワークごとに束ねる（runtime.* は package.json の imports が条件で選ぶ）。
    // cut.ts はソリッドの絵を描くときにコマンドで使う
    'packages/icons': {
      entry: ['src/runtime.*.ts', 'src/all.ts', 'cut.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // チャート。pack.ts がフレームワークごとに束ねる（runtime.* は package.json の imports が条件で選ぶ）
    'packages/charts': {
      entry: ['src/runtime.*.ts', 'types.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // 地図。pack.ts がフレームワークごとに束ねる（runtime.* は package.json の imports が条件で選ぶ）
    'packages/maps': {
      entry: ['src/runtime.*.ts', 'types.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // Markdown の部品。pack.ts がフレームワークごとに束ねる（runtime.* は package.json の imports が条件で選ぶ）
    'packages/markdown': {
      entry: ['src/runtime.*.ts', 'types.ts', 'typesRich.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // PDF ビューアー。pack.ts がフレームワークごとに束ねる（runtime.* は package.json の imports が条件で選ぶ）。
    // pdfjs-dist は import() で読む（src/pdfjs.ts）
    'packages/pdf': {
      entry: ['src/runtime.*.ts', 'types.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // 3D モデルのビューアー。形は PDF と同じ。three は import() で読む（src/three.ts）
    'packages/model': {
      entry: ['src/runtime.*.ts', 'types.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // コードのビューアー。pack.ts がフレームワークごとに束ねる（runtime.* は package.json の imports が条件で選ぶ）
    'packages/code': {
      entry: ['src/runtime.*.ts', 'types.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // Excel と Word のビューアー。PDF と同じ形
    'packages/office': {
      entry: ['src/runtime.*.ts', 'types.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // 拡大して道まで見る地図。pack.ts がフレームワークごとに束ねる（runtime.* は package.json の imports が条件で選ぶ）。
    // maplibre-gl は import() で読む（src/maplibre.ts）
    'packages/street-map': {
      entry: ['src/runtime.*.ts', 'types.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // 図のエディター。pack.ts がフレームワークごとに束ねる（runtime.* は package.json の imports が条件で選ぶ）
    'packages/diagram': {
      entry: ['src/runtime.*.ts', 'types.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // 図のエディターのアプリ。build.ts が src/main.ts と src/sw.ts をパスで束ねる
    'packages/diagram-app': {
      entry: ['src/{main,sw}.ts'],
      project: ['**/*.{ts,tsx}'],
    },
    // lint のプラグイン（@soroe/eslint-plugin）。入口は package.json の exports と tests/ を knip が見つける
    'packages/eslint-plugin': {
      // oxlint は tests/runtimes.test.ts が実行ファイルをパスで起こす（import しない）
      ignoreDependencies: ['oxlint'],
    },
  },
} satisfies KnipConfig;
