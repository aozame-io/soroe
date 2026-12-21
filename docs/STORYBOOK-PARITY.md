# Storybook との機能の対応表

Storybook の最新版にある機能を洗い出し、web-catalog でどうなっているかを並べる。足りないものは上から順に埋める。
方針は [PLAN.md](./PLAN.md) と同じで、**独自の機能は作らず Storybook の仕様・挙動に合わせる**（ロゴ・配色・名前は使わない）。

- 調べた版: npm の `storybook` **11.0.7**（`latest`、2026-12-16 公開）。`next` は 11.1.0-alpha.2
- 調べた所: 公式ドキュメント（リポジトリの `docs/`、タグ v11.0.7）と CHANGELOG（10.0〜11.0.7、11.1 の alpha）
- 調べた日: 2026-12-21

記号: ✅ ある / 🟡 一部ある / ❌ 無い / ➖ 入れない（理由つき）

## 書き方（CSF）

| Storybook の機能                                                                                                                                            | 状態 | メモ                                                                                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CSF3（meta・story・args・argTypes・decorators・loaders・parameters・render・tags・name・id）                                                                | ✅   |                                                                                                                                                                                                                                                         |
| CSF2 の関数ストーリー、`includeStories` / `excludeStories`、`subcomponents`                                                                                 | ✅   | `subcomponents` は ArgTypes をタブで並べる。表の中身は docgen か `parameters.docs.extractArgTypes` から                                                                                                                                                 |
| 自動タイトル（ファイル名の大文字小文字はそのまま、`button/Button` を 1 つにまとめる、`index` はフォルダ名）、`includeStories` / `excludeStories` の正規表現 | ✅   |                                                                                                                                                                                                                                                         |
| `stories` の `{ directory, files, titlePrefix }`（titlePrefix をタイトルの前に付ける）                                                                      | ✅   |                                                                                                                                                                                                                                                         |
| `beforeEach`（preview・meta・story）、片付け関数を返す                                                                                                      | ✅   |                                                                                                                                                                                                                                                         |
| `afterEach`（preview・meta・story）                                                                                                                         | ✅   | play の後に走る。Storybook 9 から                                                                                                                                                                                                                       |
| `beforeAll`（preview）                                                                                                                                      | ✅   | 最初の描画の前に 1 回だけ。片付け関数を返せる                                                                                                                                                                                                           |
| play の `mount`（`async ({ mount }) => { await mount(); … }`）                                                                                              | ✅   | 描画の前にモックを準備する書き方                                                                                                                                                                                                                        |
| meta / story の `globals`、preview の `initialGlobals`                                                                                                      | ✅   |                                                                                                                                                                                                                                                         |
| CSF Factories（`definePreview` → `preview.meta()` → `meta.story()`、`.extend`、`.input`、`.composed`）                                                      | 🟡   | `definePreview`・`meta.story`・`.extend`・`.composed`・`preview.type` / `meta.type` はある。`<Story>.run()` は無い                                                                                                                                      |
| `<Story>.test(name, fn)`（ストーリーに付くテスト、`test-fn` タグ）                                                                                          | ✅   | サイドバーではストーリーの下に開閉で出る。`web-catalog test`・vitest / bun test でも回る                                                                                                                                                                |
| 自動のタグ `play-fn`                                                                                                                                        | ✅   | play があるストーリーに付く                                                                                                                                                                                                                             |
| 既定のタグ `dev`・`test`・`manifest`、`autodocs`、`!tag` で外す                                                                                             | ✅   |                                                                                                                                                                                                                                                         |
| `eslint-plugin-storybook`（16 ルール・`recommended` / `csf` / `csf-strict` / `addon-interactions`、flat と .eslintrc）                                      | ✅   | `eslint-plugin-web-catalog`（packages/eslint-plugin、依存ゼロ）。接頭辞は `web-catalog/`。ESLint・oxlint・bun lint で同じ結果。`static-csf-properties` は web-catalog の索引に合わせて const・単独の文字列・`X.tags =` を報告（索引が対応したら緩める） |

## 設定（main.ts 相当 = `web-catalog.config.ts`）

| Storybook の機能                                                                                 | 状態 | メモ                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------ | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stories`（glob）・`titlePrefix`                                                                 | ✅   |                                                                                                                                                                   |
| `addons`・`features`・`refs`・`framework` 相当                                                   | ✅   | framework はレンダラー + フレームワークのプリセット。`addons` に Storybook のアドオン名（`@storybook/addon-themes` など）を書いても、同梱の自前版か内蔵機能になる |
| `staticDirs`（`{ from, to }` を含む複数）                                                        | ✅   | Storybook と同じ。省くと `public/` があればそれ                                                                                                                   |
| `previewHead`・`previewBody`・`managerHead`（文字列か関数）                                      | ✅   | アドオンのプリセットからは足さない                                                                                                                                |
| `env`・`STORYBOOK_` で始まる環境変数を preview に渡す                                            | ✅   | dev でも `process.env.*` と素の名前の `define` が効くようにした（`import.meta.env.*` はビルドだけ）                                                               |
| `tags`（`defaultFilterSelection`・`hideFromSidebar`・`hideFromAutodocs`・`hideFromFilterPanel`） | ✅   | 組み込みタグの設定も同じ形                                                                                                                                        |
| `docs.defaultName`・`docs.docsMode`                                                              | ✅   | `docs` に配列（glob）でなくオブジェクトを書く                                                                                                                     |
| `logLevel`・`core.disableTelemetry`                                                              | ✅   | テレメトリは元から送らない                                                                                                                                        |
| `security`（`insecureIframeMessaging` など）                                                     | 🟡   | postMessage は同じ origin だけ受ける（緩める設定は無い）                                                                                                          |
| `indexers`（独自のストーリー形式）                                                               | ❌   |                                                                                                                                                                   |
| `build.test`（テスト用に軽いビルド）                                                             | ✅   | `disableMDXEntries`・`disableAutoDocs`・`disableDocgen`・`disabledAddons`。sourcemap の項目は対象が無い                                                           |
| `typescript.reactDocgen: false`（docgen を切る）                                                 | ✅   | ほかの `typescript` の値は読まない                                                                                                                                |
| `viteFinal`・`webpackFinal`・`swc`・`babel`                                                      | ➖   | Bun が TypeScript を直接読む。束ねの設定は bunfig.toml のプラグイン                                                                                               |

## CLI

| Storybook の機能                                                                                           | 状態 | メモ                                                       |
| ---------------------------------------------------------------------------------------------------------- | ---- | ---------------------------------------------------------- |
| `dev`・`build`・`index`（`storybook index`）・`init`                                                       | ✅   |                                                            |
| `-p` / `--port`・`--host`・`-o` / `--output-dir`・`--open` / `--no-open`                                   | ✅   |                                                            |
| `--exact-port`（空いていなければ落ちる）・`--initial-path`・`--smoke-test`・`--ci`・`--https`（`--ssl-*`） | ✅   |                                                            |
| `--quiet`・`--loglevel`・`--debug`                                                                         | ✅   |                                                            |
| `--docs`（Docs だけのモード）                                                                              | ✅   |                                                            |
| `--stats-json`                                                                                             | ✅   | build だけ。Bun の metafile を `preview-stats.json` に書く |
| `--test`（ビルドを軽くする）                                                                               | ✅   |                                                            |
| `--preview-only`・`-c` / `--config-dir`                                                                    | ❌   | `--preview-url` は Storybook 11 に無い                     |
| `upgrade`・`migrate`・`automigrate`・`doctor`・`add`・`remove`・`info`                                     | ➖   | Storybook 本体の版上げ用。対象が無い                       |

## 画面（manager）

| Storybook の機能                                                                                                              | 状態 | メモ                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------- |
| サイドバー（検索・開閉・選んだものを含むコンポーネントも閉じる）・ルート・`storySort`                                         | ✅   |                                                                                                       |
| サイドバーのタグの絞り込み（含める / 除く、既定の選択）                                                                       | ✅   | URL は `tags=a;!b;$docs`。Documentation / Play / Testing の組み込みの絞り込みも                       |
| `addons.setConfig`（`navSize`・`panelPosition`・`showToolbar`・`enableShortcuts`・`selectedPanel`・`sidebar.showRoots` など） | ✅   |                                                                                                       |
| `layoutCustomisations`（`showSidebar` / `showToolbar` / `showPanel` を関数で決める）・`toolbar.<id>.hidden`                   | ✅   |                                                                                                       |
| URL の `full=1`・`nav=0`・`panel=0\|right\|bottom`・`shortcuts=0`・`addonPanel=`、独自のパラメーターを preview に渡す         | ✅   | 開いたときだけ効き、保存はしない（Storybook と同じ）。`addonPanel` は Storybook のパネル id も読む    |
| 既定のキーボードショートカット                                                                                                | ✅   |                                                                                                       |
| Keyboard shortcuts のページ（一覧と変更）・About のページ・サイドバーのメニュー                                               | ✅   | What's new・オンボーディングは無し。About は版とドキュメントへのリンクだけ                            |
| F6 / Shift+F6 のランドマーク移動                                                                                              | ✅   |                                                                                                       |
| エディタで開く（Open in editor）                                                                                              | ✅   | dev だけ。`Bun.openInEditor` を使う（エディタが無いときは通知）。サイドバーの右クリックメニューは無い |
| OS に従うライト / ダーク、`storybook/theming` の `create`                                                                     | ✅   |                                                                                                       |
| Change detection（git の差分からサイドバーに new / modified を出す、Review ボタン）                                           | ❌   | dev だけ。Storybook でもまだ preview                                                                  |
| 状態の API（`experimental_getStatusStore`、サイドバーの状態アイコン）                                                         | ❌   | Change detection とテストの結果が使う                                                                 |
| Controls から新しいストーリーを保存・上書き（`disableSaveFromUI`）                                                            | ❌   | dev だけ。ファイルを書き換える                                                                        |
| サイドバーから新しいストーリーのファイルを作る                                                                                | ❌   | dev だけ                                                                                              |
| テストのウィジェット（サイドバー下で Vitest を回す・カバレッジ）                                                              | ➖   | Vitest アドオンの UI。`web-catalog test` と `web-catalog/vitest` がある                               |

## 組み込みの機能（essentials）

| Storybook の機能                                                                                         | 状態 | メモ                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Actions（`fn()`・`argTypesRegex` 相当）                                                                  | ✅   | `fn()` は `web-catalog` のものも、フレームワーク・`sb.mock` のモックも Vitest のスパイ。ストーリーごとに戻す（Storybook と同じ登録簿） |
| Backgrounds（`options`・`globals.backgrounds`・グリッド）                                                | ✅   |                                                                                                                                        |
| Controls（型からの推測・`if`・`mapping`・`presetColors`）                                                | ✅   |                                                                                                                                        |
| `parameters.controls` の `include`・`exclude`・`sort`・`expanded`・`matchers`・`presetColors`・`disable` | ✅   | 既定は Storybook と同じく名前とコントロールだけの表示（`expanded: true` で説明と既定値も）。docs の表は `parameters.docs.argTypes`     |
| Highlight（`HIGHLIGHT`・`REMOVE_HIGHLIGHT`・`RESET_HIGHLIGHT`・`SCROLL_INTO_VIEW`・メニュー）            | ✅   | `web-catalog/highlight`。a11y の違反の位置もこれで示す                                                                                 |
| Measure・Outline・Viewport（`options`・`globals.viewport`・回転）・Toolbars & globals・Themes            | ✅   |                                                                                                                                        |
| `parameters.layout`（`centered`・`fullscreen`・`padded`）                                                | ✅   |                                                                                                                                        |

## Docs

| Storybook の機能                                                                                         | 状態 | メモ                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autodocs（`autodocs` タグ）・MDX・Markdown のページ・JSDoc の説明                                        | ✅   |                                                                                                                                                                                                                                              |
| docgen（コンポーネントの props から argTypes・Controls・表・説明を作る）                                 | 🟡   | React・Preact・hono/jsx・Vue（`<script setup>`）。JSDoc は最初の `@タグ` まで、`@default` も読む。型はソースの文字から読む（型検査はしない）ので、ジェネリクスや外部パッケージの型は名前のまま。dev は起動時に読む。Svelte・Lit・HTML は無し |
| MDX の remark / rehype プラグイン（docs アドオンの `mdxPluginOptions`）                                  | ✅   | MDX アドオンの options に書く。このときは @mdx-js/mdx で変換                                                                                                                                                                                 |
| ブロック Meta・Title・Subtitle・Description・Primary・Canvas・Story・Stories・ArgTypes・Controls・Source | ✅   | Controls は表だけ                                                                                                                                                                                                                            |
| ブロック ColorPalette / ColorItem・IconGallery / IconItem・Typeset                                       | ✅   |                                                                                                                                                                                                                                              |
| ブロック Markdown・Unstyled・Wrapper・Heading・Subheading・Anchor、見出しの id                           | ✅   | Markdown は marked を同梱（使うときだけ読む）                                                                                                                                                                                                |
| フック `useOf`                                                                                           | ❌   | React で自作ブロックを書く API。ブロックが DOM なので未対応                                                                                                                                                                                  |
| 目次（`parameters.docs.toc`・TableOfContents）                                                           | ✅   | tocbot ではなく自前。`unsafeTocbotOptions` は無視                                                                                                                                                                                            |
| `parameters.docs.page` / `container` / `description` / `story.inline・height` / `canvas.sourceState`     | 🟡   | `canvas.sourceState` はある                                                                                                                                                                                                                  |
| Code パネル（`parameters.docs.codePanel`）                                                               | 🟡   | Code タブは常に出る（パラメーターで出し分けない）                                                                                                                                                                                            |

## テスト

| Storybook の機能                                                                             | 状態 | メモ                                                                                                                          |
| -------------------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------- |
| `storybook/test`（expect・fn・spyOn・userEvent・within・waitFor・mocked・`sb.mock`）         | ✅   | `web-catalog/test`                                                                                                            |
| Interactions（ステップ実行・`step`）・a11y（`parameters.a11y.test`）                         | ✅   |                                                                                                                               |
| a11y の見え方のシミュレーション（ぼやけ・色覚の種類）                                        | ✅   | `globals.vision`。フィルターは Storybook と同じ値                                                                             |
| `parameters.test.dangerouslyIgnoreUnhandledErrors`・`clearMocks` / `restoreMocks` 相当の既定 | 🟡   | モックの戻しはある                                                                                                            |
| Vitest アドオン相当（`web-catalog/vitest`）・ポータブルストーリー（`composeStories`）        | ✅   |                                                                                                                               |
| test-runner 相当（`web-catalog test`）・ビジュアルテスト                                     | ✅   | 何も描かれなかったストーリーは失敗にする（Storybook は見ない）。ビジュアルテストは `parameters.chromatic` の modes なども読む |
| Vitest の `initialGlobals`（テーマ・ビューポート・ロケールごとに回す）                       | ❌   | Storybook 10.5 から                                                                                                           |

## 共有・AI

| Storybook の機能                                                                     | 状態 | メモ                                                                        |
| ------------------------------------------------------------------------------------ | ---- | --------------------------------------------------------------------------- |
| 静的ビルドの公開・Composition（`refs`）・埋め込み（`iframe.html?id=…`）              | ✅   |                                                                             |
| パッケージの Composition（依存の `package.json` の `storybook.url` を自動で ref に） | ❌   |                                                                             |
| Manifests（`manifests/components.json`・docs のマニフェスト、`manifest` タグ）       | ❌   | AI のエージェント向けに部品の一覧と props を出す。Storybook 11 の中心の一つ |
| MCP サーバー（`@storybook/addon-mcp`）・エージェント向けのスキル                     | ❌   | マニフェストの後で考える                                                    |
| Chromatic との連携・Agentic UI review                                                | ➖   | Chromatic は入れない（決定済み）                                            |

## フレームワーク（`@storybook/nextjs` など）

Storybook 公式のフレームワークのパッケージと比べる。web-catalog は Next.js 本体を動かさず、Bun のプラグインでモジュールをモックに差し替える（[get-started/frameworks/](./get-started/frameworks/index.md)）。Storybook も Next.js 本体は動かさず、webpack / Vite で同じことをしている。

| Storybook の機能                                                                                                                  | 状態 | メモ                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js: `next/navigation`・`next/router` のモックと `parameters.nextjs.navigation` / `router`                                    | ✅   |                                                                                                                                                       |
| Next.js: `parameters.nextjs.appDirectory`・`image`                                                                                | ✅   |                                                                                                                                                       |
| Next.js: `@storybook/nextjs/*.mock`（`navigation`・`router`・`headers`・`cache`。`getRouter()`、書き込める `headers()`）          | ✅   | `web-catalog/nextjs/*.mock`。ストーリーごとにローダーで作り直し、`beforeEach` で書き込める                                                            |
| Next.js: `next/image`（ローカル・リモート）・画像の静的インポート（`logo.src`）                                                   | ✅   | 静的インポートは `{ src, width, height, blurDataURL }`（サイズは画像のヘッダーから）                                                                  |
| Next.js: `next/font/google`・`next/font/local`・テストでのフォントのモック                                                        | 🟡   | Google Fonts は `<link>` を入れるだけ（Storybook はビルドのときに取ってくる）                                                                         |
| Next.js: `next/head`・`next/script`・`next/dynamic`・Runtime config（`getConfig`）                                                | 🟡   | `getConfig` が無い                                                                                                                                    |
| Next.js: Sass / SCSS・CSS Modules・Styled JSX・PostCSS・Tailwind                                                                  | 🟡   | CSS Modules と Tailwind v4 だけ。Sass・Styled JSX・PostCSS は無い                                                                                     |
| Next.js: 絶対パス・モジュールの別名・サブパスの import（`#`）                                                                     | ✅   | tsconfig の `paths` と package.json の `imports`                                                                                                      |
| Next.js: `nextConfigPath`（`next.config` の `env`・`images`・`basePath` を読む）                                                  | ❌   | `next.config` を読まない                                                                                                                              |
| Next.js: `features.experimentalRSC`（ストーリーを Suspense で包み、非同期のサーバーコンポーネントを描く）・`parameters.react.rsc` | ✅   | フラグ無しで常に有効。入れ子の async コンポーネントも描く（Suspense の代わりにストーリー全体が読み込みを待つので、`parameters.react.rsc` は要らない） |
| SvelteKit: `$app/state`（書ける `page`・`navigating`・`updated`）・`$app/navigation`・`$app/forms` のモック                       | ✅   | `beforeEach` で書く（Storybook 11 と同じ）。`parameters.sveltekit` / `sveltekit_experimental` はエラー。`$app/stores` も `$app/state` に付いてくる    |
| SvelteKit: `@storybook/sveltekit/navigation.mock`（`link`・`setAfterNavigate`）・`forms.mock`（`formAction`・`use:enhance`）      | ✅   | `web-catalog/sveltekit/navigation.mock`・`forms.mock`。リンクのクリックは `link` に（新しい窓・download・修飾キーはブラウザ任せ）                     |
| SvelteKit: `$app/env`・`$app/paths`・`$env/*/public`・`$lib`・`static/` をルートで配る                                            | 🟡   | `static/` は自動では配らない（`staticDirs: ['static']` と書く）。`$app/env/public` は無い                                                             |
| SvelteKit: Docs ページで同じモックを共有するストーリーのエラー（`SvelteKitMocksSharedOnDocsPageError`）                           | ❌   |                                                                                                                                                       |
| Nuxt（コミュニティ製 `@storybook-vue/nuxt`。Nuxt を Vite で動かし、自動インポートや `nuxt.config` は本物）                        | 🟡   | web-catalog は自動インポートを真似る作り。`nuxt.config` を読まない                                                                                    |
| Astro                                                                                                                             | ➖   | Storybook 公式には無い（コミュニティ製の `storybook-astro` 0.2.1 のみ）。今ある分は残し、広げない                                                     |

## ネットワークのモック・PWA

| Storybook の機能                                                                                                                                             | 状態 | メモ                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| MSW: 本物の `msw` と `msw-storybook-addon`（3.x）。CSF Next は `addonMsw()`、CSF3 は `mswLoader()` と `parameters.msw`、`beforeEach({ msw })` で `msw.use()` | ✅   | CSF3 の `mswLoader()` と `parameters.msw` を例の 7 フレームワークで確かめた（Chrome の本物の Service Worker）。`mswLoader()` を `loaders` に入れても型が通ることを別プロジェクトの型検査テストで確かめる。CSF Next の `addonMsw()` は `web-catalog/storybook-compat` プラグインが要る（未検証）。独自の `web-catalog/msw` は外した |
| MSW の Service Worker（`npx msw init public` で作る `mockServiceWorker.js` を `staticDirs` で配る）                                                          | ✅   | `staticDirs` で配る                                                                                                                                                                                                                                                                                                                |
| `staticDirs`（manifest・Service Worker などの静的ファイルをルートで配る）                                                                                    | ✅   |                                                                                                                                                                                                                                                                                                                                    |
| 部品が登録する Service Worker・PWA の manifest                                                                                                               | ✅   | Storybook と同じく特別な扱いは無い。プレビューと同じオリジンで登録される                                                                                                                                                                                                                                                           |
| カタログ自体をオフラインで開く・インストールする（PWA 化）                                                                                                   | ➖   | Storybook に無い                                                                                                                                                                                                                                                                                                                   |
| SvelteKit の `$app/service-worker`                                                                                                                           | ➖   | Storybook も対応しない                                                                                                                                                                                                                                                                                                             |

## 人気のアドオン（npm の週間ダウンロード数順、2026-12-21 時点）

UI だけのアドオンは React 無しの自前版を同梱し、`addons` に Storybook の名前を書いても自前版を読む。プレビュー側が本体のもの（MSW など）は本物をそのまま使う。

| アドオン（週間 DL）                                                             | 状態 | メモ                                                                                   |
| ------------------------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------- |
| `@storybook/addon-docs`（3,145 万）・`@storybook/addon-a11y`（2,177 万）        | ✅   | 内蔵                                                                                   |
| `@storybook/addon-vitest`（1,192 万）                                           | ✅   | `web-catalog/vitest`・`web-catalog test`                                               |
| `@storybook/addon-links`（1,028 万）・`@storybook/addon-themes`（749 万）       | ✅   | 同梱の自前版                                                                           |
| `@chromatic-com/storybook`（814 万）・`@storybook/addon-onboarding`（492 万）   | ➖   | 入れない（名前を書いても警告して飛ばす）                                               |
| `msw-storybook-addon`（551 万）                                                 | ✅   | 本物をそのまま                                                                         |
| `@storybook/addon-mcp`（430 万）                                                | ❌   | 「共有・AI」の表。マニフェストの後                                                     |
| `@storybook/addon-designs`（340 万）・`storybook-addon-pseudo-states`（233 万） | ✅   | 同梱の自前版                                                                           |
| `storybook-addon-tag-badges`（68 万）                                           | ✅   | 同梱の自前版。MDX の `MDXBadges` とツールチップのリンクは未                            |
| `storybook-dark-mode`（65 万）・`@vueless/storybook-dark-mode`（44 万）         | ✅   | 同梱の自前版。`useDarkMode` はプレビューのフック版と React 版（`/react`）の 2 つ       |
| `@storybook/addon-svelte-csf`（37 万）                                          | ❌   | Svelte で書くストーリー形式。インデクサーが要る                                        |
| `storybook-addon-remix-react-router`（35 万）                                   | ✅   | 移植（Apache-2.0）。パネルは React 無しで、中身はオブジェクトインスペクターでなく JSON |
| `@storybook/addon-coverage`（32 万）                                            | ❌   | istanbul（Vite / webpack 前提）。Bun のカバレッジで考え直す                            |
| `storybook-addon-rtl`（20 万）                                                  | 🟡   | 同梱の i18n が `dir` を切り替える。ツールの形は違う                                    |
| `storybook-react-i18next`（16 万）                                              | ❌   |                                                                                        |

## 実際のプロジェクトでの互換

公開されている Storybook のプロジェクト 7 つ（React 4・Vue・Svelte（SvelteKit）・Web Components）を、`.storybook/main.ts` をほぼそのまま写した設定で動かして見つけた違い。

| Storybook の挙動                                                                                                              | 状態 | メモ                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `parameters.layout` を `<body>` のクラス（`sb-main-padded` など）で付ける。プロジェクトの `#storybook-root` の CSS が上に効く | ✅   | 前は `#storybook-root` に詳細度の高い padding を付けていて、プロジェクトの CSS が負けた。ページに既定のフォントも付けない                       |
| React のフレームワークは tsconfig が `"jsx": "react"` でも自動 JSX ランタイム                                                 | ✅   | `import React` の無いファイルが動く。`jsxImportSource` とプラグマはそのまま                                                                     |
| Vue の `defineProps<Props>()` が別ファイル・パッケージの型（`extends`）を読む                                                 | ✅   | `typescript` が入っていれば `@vitejs/plugin-vue` と同じ                                                                                         |
| Svelte のパッケージを `svelte` の export 条件で解決する                                                                       | ✅   | `svelte` の条件しか無いライブラリ                                                                                                               |
| SvelteKit の `kit.alias` の `'name/*': 'path/*'`                                                                              | ✅   |                                                                                                                                                 |
| `stories` に入れた MDX（CSF と同じ glob）                                                                                     | ✅   | 前は CSF として読んで失敗した                                                                                                                   |
| `titlePrefix` をファイルに書いたタイトル（`title`・MDX の `<Meta title>`）にも付ける                                          | ✅   |                                                                                                                                                 |
| MDX のページのタグ（preview の `tags`、`<Meta of>` の CSF の meta の `tags`）                                                 | ✅   |                                                                                                                                                 |
| meta のコメントに `'` があっても `excludeStories` などを読む                                                                  | ✅   |                                                                                                                                                 |
| MDX の本文の「from」を import と取り違えない                                                                                  | ✅   | 前は本文に `` from `<x>` `` があるとビルドが壊れた                                                                                              |
| ライトモードで `.storybook/manager.ts` の `addons.setConfig`・`themes`（`storybook/manager-api`・`storybook/theming`）        | ✅   | プロジェクトのファイルからだけ。React のアドオン（パッケージ）は今までどおり `managerMode: 'react'` を案内                                      |
| `storybook/test` の import（`web-catalog/storybook-compat` で `web-catalog/test` に）                                         | ✅   |                                                                                                                                                 |
| `SET_GLOBALS` イベント                                                                                                        | ✅   | preview の準備ができたとき 1 回                                                                                                                 |
| PostCSS の設定（`.postcssrc`・`postcss.config.*`）を読む                                                                      | ❌   | Vite の builder は自動で読む。Tailwind v4 は `bun-plugin-tailwind` で代わりになる                                                               |
| React の `framework.options.strictMode`                                                                                       | ❌   |                                                                                                                                                 |
| `experimental_indexers`（`.test.ts`・`.vrt.ts` をストーリーとして読む）                                                       | ❌   | `indexers` と同じ                                                                                                                               |
| 壊れた CSS（`,` だけの行など）を通す                                                                                          | ➖   | Bun の CSS パーサーはエラーにする。webpack / Vite は通す                                                                                        |
| ストーリーの context の `component`・`componentId`・`kind`・`story`・`tags`・`initialArgs`                                    | ✅   | Storybook の web components の `render` を直接呼ぶプロジェクトが `component` を読む                                                             |
| `storybook/actions` の `action`・`actions`                                                                                    | ✅   | `web-catalog/actions`（compat プラグインで `storybook/actions` も）                                                                             |
| プレビューの `globalThis.FEATURES`（Storybook 11 の既定値 + config の `features`）                                            | ✅   | web components の `render` は `docgenServer` のときだけ `*-slot`・`*-attr` の args を当てる                                                     |
| プロジェクトの外のストーリー（`{ directory: '../icons' }`）の `importPath` が `../icons/...`                                  | ✅   | 前は `./../` になり、静的ビルドで読み込めなかった                                                                                               |
| `parameters.a11y` の `config`・`options`（`runOnly`）・`context`、`region` ルールは既定でオフ                                 | ✅   | 前は `rules` だけで、WCAG だけに絞ったプロジェクトでもベストプラクティスの違反で落ちた                                                          |
| `makeDecorator`（`storybook/preview-api`）                                                                                    | ✅   |                                                                                                                                                 |
| MDX の `import { Meta } from '@storybook/addon-docs/blocks'`（`@storybook/blocks` も）                                        | ✅   | web-catalog のブロックになる                                                                                                                    |
| React で書いた自作の Docs ブロック・`parameters.docs.container`（`useOf` など）                                               | ❌   | Docs は React を使わない。`useOf` も未                                                                                                          |
| React モードで本物の `@storybook/addon-designs`                                                                               | ❌   | `storybook/theming/emotion` の `jsx` が要る。ライトモードの自前版は動く                                                                         |
| Vite の `resolve.alias` をプラグインで書く                                                                                    | ➖   | Bun 1.5 はプラグインが解決したファイルにそのフォルダーの tsconfig を当てない（`experimentalDecorators` が効かない）。tsconfig の `paths` で書く |

## 埋める順番

1. ~~**play と前後の処理**: `mount`・`afterEach`・`beforeAll`・`play-fn` タグ~~（済み）
2. ~~**CSF Factories**: `definePreview` / `meta.story` / `.extend` / `.test`（`test-fn`）~~（済み。`run()` は残り）
3. **画面**: ~~タグの絞り込みと `tags` の設定~~（済み）、~~URL の `full` / `nav` / `panel`、`layoutCustomisations`~~（済み）、
   ~~ショートカットと About のページ、F6、エディタで開く~~（済み）
4. ~~**Highlight** と a11y の見え方のシミュレーション~~（済み）
5. **Docs のブロック**: ColorPalette・IconGallery・Typeset・Markdown・Unstyled・Wrapper・`useOf`・目次、~~`subcomponents`、
   `parameters.controls` の `include` などの表示の設定~~（済み）
6. ~~**MSW と `staticDirs`**: `msw-storybook-addon` がそのまま動くようにし、独自の `web-catalog/msw` を外す~~（済み）
7. **フレームワーク**: ~~SvelteKit の Storybook 11 の形（`beforeEach` とモックのモジュール）~~（済み）、~~Next.js の `*.mock`・`appDirectory`~~（済み）、~~Next.js の RSC・画像の静的インポート~~（済み）
8. ~~**CLI と設定**~~（済み。残りは `--preview-only`・`--config-dir`・`indexers`・`security`）
9. **Change detection** と状態の API
10. **Manifests**
11. Controls からの保存・ストーリーのファイルを作る

PR が入るたびにこの表の状態を更新する。
