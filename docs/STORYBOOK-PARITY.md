# Storybook との機能の対応表

Storybook の最新版にある機能を洗い出し、web-catalog でどうなっているかを並べる。足りないものは上から順に埋める。
方針は [PLAN.md](./PLAN.md) と同じで、**独自の機能は作らず Storybook の仕様・挙動に合わせる**（ロゴ・配色・名前は使わない）。

- 調べた版: npm の `storybook` **11.0.7**（`latest`、2026-12-16 公開）。`next` は 11.1.0-alpha.2
- 調べた所: 公式ドキュメント（リポジトリの `docs/`、タグ v11.0.7）と CHANGELOG（10.0〜11.0.7、11.1 の alpha）
- 調べた日: 2026-12-21

記号: ✅ ある / 🟡 一部ある / ❌ 無い / ➖ 入れない（理由つき）

## 書き方（CSF）

| Storybook の機能                                                                                       | 状態 | メモ                                                                                                                     |
| ------------------------------------------------------------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------ |
| CSF3（meta・story・args・argTypes・decorators・loaders・parameters・render・tags・name・id）           | ✅   |                                                                                                                          |
| CSF2 の関数ストーリー、`includeStories` / `excludeStories`、`subcomponents`                            | ✅   | `subcomponents` は ArgTypes をタブで並べる。表の中身は docgen（下の Docs の表）か `parameters.docs.extractArgTypes` から |
| `beforeEach`（preview・meta・story）、片付け関数を返す                                                 | ✅   |                                                                                                                          |
| `afterEach`（preview・meta・story）                                                                    | ✅   | play の後に走る。Storybook 9 から                                                                                        |
| `beforeAll`（preview）                                                                                 | ✅   | 最初の描画の前に 1 回だけ。片付け関数を返せる                                                                            |
| play の `mount`（`async ({ mount }) => { await mount(); … }`）                                         | ✅   | 描画の前にモックを準備する書き方                                                                                         |
| meta / story の `globals`、preview の `initialGlobals`                                                 | ✅   |                                                                                                                          |
| CSF Factories（`definePreview` → `preview.meta()` → `meta.story()`、`.extend`、`.input`、`.composed`） | 🟡   | `definePreview`・`meta.story`・`.extend`・`.composed`・`preview.type` / `meta.type` はある。`<Story>.run()` は無い       |
| `<Story>.test(name, fn)`（ストーリーに付くテスト、`test-fn` タグ）                                     | ✅   | サイドバーではストーリーの下に開閉で出る。`web-catalog test`・vitest / bun test でも回る                                 |
| 自動のタグ `play-fn`                                                                                   | ✅   | play があるストーリーに付く                                                                                              |
| 既定のタグ `dev`・`test`・`manifest`、`autodocs`、`!tag` で外す                                        | ✅   |                                                                                                                          |

## 設定（main.ts 相当 = `web-catalog.config.ts`）

| Storybook の機能                                                                                 | 状態 | メモ                                                                   |
| ------------------------------------------------------------------------------------------------ | ---- | ---------------------------------------------------------------------- |
| `stories`（glob）・`titlePrefix`                                                                 | 🟡   | `{ directory, files, titlePrefix }` の形（フォルダごとの接頭辞）が無い |
| `addons`・`features`・`refs`・`framework` 相当                                                   | ✅   | framework はレンダラー + フレームワークのプリセット                    |
| `staticDirs`（`{ from, to }` を含む複数）                                                        | 🟡   | `staticDir` 1 つだけ                                                   |
| `previewHead`                                                                                    | ✅   |                                                                        |
| `previewBody`・`managerHead`                                                                     | ❌   |                                                                        |
| `env`・`STORYBOOK_` で始まる環境変数を preview に渡す                                            | 🟡   | `define` はある                                                        |
| `tags`（`defaultFilterSelection`・`hideFromSidebar`・`hideFromAutodocs`・`hideFromFilterPanel`） | ✅   | 組み込みタグの設定も同じ形                                             |
| `docs.defaultName`・`docs.docsMode`                                                              | ❌   |                                                                        |
| `logLevel`・`core.disableTelemetry`                                                              | 🟡   | テレメトリは元から送らない。ログの段階が無い                           |
| `security`（`insecureIframeMessaging` など）                                                     | 🟡   | postMessage は同じ origin だけ受ける（緩める設定は無い）               |
| `indexers`（独自のストーリー形式）                                                               | ❌   |                                                                        |
| `build.test`（テスト用に軽いビルド）                                                             | ❌   | `--test` と一緒に                                                      |
| `typescript.reactDocgen: false`（docgen を切る）                                                 | ✅   | ほかの `typescript` の値は読まない                                     |
| `viteFinal`・`webpackFinal`・`swc`・`babel`                                                      | ➖   | Bun が TypeScript を直接読む。束ねの設定は bunfig.toml のプラグイン    |

## CLI

| Storybook の機能                                                                   | 状態 | メモ                                 |
| ---------------------------------------------------------------------------------- | ---- | ------------------------------------ |
| `dev`・`build`・`index`（`storybook index`）・`init`                               | ✅   |                                      |
| `-p` / `--port`・`--host`・`-o` / `--output-dir`・`--open` / `--no-open`           | ✅   |                                      |
| `--exact-port`（空いていなければ落ちる）・`--initial-path`・`--smoke-test`・`--ci` | ❌   |                                      |
| `--quiet`・`--loglevel`                                                            | ❌   |                                      |
| `--docs`（Docs だけのモード）                                                      | ❌   |                                      |
| `--test`（ビルドを軽くする）・`--preview-url`・`--stats-json`                      | ❌   |                                      |
| `upgrade`・`migrate`・`automigrate`・`doctor`・`add`・`remove`・`info`             | ➖   | Storybook 本体の版上げ用。対象が無い |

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

| Storybook の機能                                                                                         | 状態 | メモ                                                                                                                               |
| -------------------------------------------------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Actions（`fn()`・`argTypesRegex` 相当）                                                                  | ✅   |                                                                                                                                    |
| Backgrounds（`options`・`globals.backgrounds`・グリッド）                                                | ✅   |                                                                                                                                    |
| Controls（型からの推測・`if`・`mapping`・`presetColors`）                                                | ✅   |                                                                                                                                    |
| `parameters.controls` の `include`・`exclude`・`sort`・`expanded`・`matchers`・`presetColors`・`disable` | ✅   | 既定は Storybook と同じく名前とコントロールだけの表示（`expanded: true` で説明と既定値も）。docs の表は `parameters.docs.argTypes` |
| Highlight（`HIGHLIGHT`・`REMOVE_HIGHLIGHT`・`RESET_HIGHLIGHT`・`SCROLL_INTO_VIEW`・メニュー）            | ✅   | `web-catalog/highlight`。a11y の違反の位置もこれで示す                                                                             |
| Measure・Outline・Viewport（`options`・`globals.viewport`・回転）・Toolbars & globals・Themes            | ✅   |                                                                                                                                    |
| `parameters.layout`（`centered`・`fullscreen`・`padded`）                                                | ✅   |                                                                                                                                    |

## Docs

| Storybook の機能                                                                                         | 状態 | メモ                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autodocs（`autodocs` タグ）・MDX・Markdown のページ・JSDoc の説明                                        | ✅   |                                                                                                                                                                                                                     |
| docgen（コンポーネントの props から argTypes・Controls・表・説明を作る）                                 | 🟡   | React・Preact・hono/jsx・Vue（`<script setup>`）。型はソースの文字から読む（TypeScript の型検査はしない）ので、ジェネリクスや外部パッケージの型は名前のまま。Svelte・Lit・HTML は無し（Storybook の既定でも出ない） |
| ブロック Meta・Title・Subtitle・Description・Primary・Canvas・Story・Stories・ArgTypes・Controls・Source | ✅   | Controls は表だけ                                                                                                                                                                                                   |
| ブロック ColorPalette / ColorItem・IconGallery / IconItem・Typeset                                       | ❌   | デザイントークンのページでよく使う                                                                                                                                                                                  |
| ブロック Markdown・Unstyled・Wrapper、フック `useOf`                                                     | ❌   |                                                                                                                                                                                                                     |
| 目次（`parameters.docs.toc`・TableOfContents）                                                           | ❌   |                                                                                                                                                                                                                     |
| `parameters.docs.page` / `container` / `description` / `story.inline・height` / `canvas.sourceState`     | 🟡   | `canvas.sourceState` はある                                                                                                                                                                                         |
| Code パネル（`parameters.docs.codePanel`）                                                               | 🟡   | Code タブは常に出る（パラメーターで出し分けない）                                                                                                                                                                   |

## テスト

| Storybook の機能                                                                             | 状態 | メモ                                              |
| -------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------- |
| `storybook/test`（expect・fn・spyOn・userEvent・within・waitFor・mocked・`sb.mock`）         | ✅   | `web-catalog/test`                                |
| Interactions（ステップ実行・`step`）・a11y（`parameters.a11y.test`）                         | ✅   |                                                   |
| a11y の見え方のシミュレーション（ぼやけ・色覚の種類）                                        | ✅   | `globals.vision`。フィルターは Storybook と同じ値 |
| `parameters.test.dangerouslyIgnoreUnhandledErrors`・`clearMocks` / `restoreMocks` 相当の既定 | 🟡   | モックの戻しはある                                |
| Vitest アドオン相当（`web-catalog/vitest`）・ポータブルストーリー（`composeStories`）        | ✅   |                                                   |
| test-runner 相当（`web-catalog test`）・ビジュアルテスト                                     | ✅   |                                                   |
| Vitest の `initialGlobals`（テーマ・ビューポート・ロケールごとに回す）                       | ❌   | Storybook 10.5 から                               |

## 共有・AI

| Storybook の機能                                                                     | 状態 | メモ                                                                        |
| ------------------------------------------------------------------------------------ | ---- | --------------------------------------------------------------------------- |
| 静的ビルドの公開・Composition（`refs`）・埋め込み（`iframe.html?id=…`）              | ✅   |                                                                             |
| パッケージの Composition（依存の `package.json` の `storybook.url` を自動で ref に） | ❌   |                                                                             |
| Manifests（`manifests/components.json`・docs のマニフェスト、`manifest` タグ）       | ❌   | AI のエージェント向けに部品の一覧と props を出す。Storybook 11 の中心の一つ |
| MCP サーバー（`@storybook/addon-mcp`）・エージェント向けのスキル                     | ❌   | マニフェストの後で考える                                                    |
| Chromatic との連携・Agentic UI review                                                | ➖   | Chromatic は入れない（決定済み）                                            |

## 埋める順番

1. ~~**play と前後の処理**: `mount`・`afterEach`・`beforeAll`・`play-fn` タグ~~（済み）
2. ~~**CSF Factories**: `definePreview` / `meta.story` / `.extend` / `.test`（`test-fn`）~~（済み。`run()` は残り）
3. **画面**: ~~タグの絞り込みと `tags` の設定~~（済み）、~~URL の `full` / `nav` / `panel`、`layoutCustomisations`~~（済み）、
   ~~ショートカットと About のページ、F6、エディタで開く~~（済み）
4. ~~**Highlight** と a11y の見え方のシミュレーション~~（済み）
5. **Docs のブロック**: ColorPalette・IconGallery・Typeset・Markdown・Unstyled・Wrapper・`useOf`・目次、~~`subcomponents`、
   `parameters.controls` の `include` などの表示の設定~~（済み）
6. **CLI と設定**: `--exact-port`・`--initial-path`・`--smoke-test`・`--quiet` / `--loglevel`・`--docs`・`--test`、
   `staticDirs`・`previewBody`・`managerHead`・`env`・`docs.defaultName`
7. **Change detection** と状態の API
8. **Manifests**
9. Controls からの保存・ストーリーのファイルを作る

PR が入るたびにこの表の状態を更新する。
