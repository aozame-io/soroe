# 構成（アーキテクチャ）

どこに何があり、どのファイルが何を読んでよいかの決まり。決まりは `mise run lint:arch`（`scripts/architecture.ts`）が
import を辿って確かめる。中身は `scripts/architecture/boundaries.ts` に 1 か所で書いてある。

## リポジトリの地図

| 場所                                         | 中身                                                                                                                                                                                                                                |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bin/`                                       | npm などで入れた人の手元で Node が動かす起動シム。bun を探して `src/cli.ts` を起こす                                                                                                                                                |
| `src/`                                       | 本体（`@soroe/soroe`）。ビルドせず、TypeScript のまま配る                                                                                                                                                                           |
| `packages/ui`・`packages/icons`              | Soroe の画面のデザインシステムとアイコン。Soroe の外でも使えるパッケージ。`ui/drag`・`ui/draw`・`ui/page`・`ui/picture` は部品を知らない土台で、本体のアドオンも同じ `ui/draw` で描き、`ui/page` で測り、`ui/picture` で SVG を作る |
| `packages/charts`                            | Soroe UI の見た目のチャート。`@soroe/ui` のトークンと `UiProvider` を使う別パッケージ                                                                                                                                               |
| `packages/maps`                              | Soroe UI の見た目の世界地図。地図のデータ（Natural Earth）を持つ別パッケージ                                                                                                                                                        |
| `packages/markdown`                          | Soroe UI の見た目で Markdown を出す部品。`@soroe/ui` のトークンを使う別パッケージ                                                                                                                                                   |
| `packages/pdf`                               | Soroe UI の見た目の PDF ビューアー。PDF を読むのは pdf.js で、使う人が入れる                                                                                                                                                        |
| `packages/model`                             | Soroe UI の見た目の 3D モデルのビューアー。読んで描くのは three.js で、使う人が入れる                                                                                                                                               |
| `packages/code`                              | Soroe UI の見た目のコードのビューアー。色分けする highlight.js は、言語ごとに分けて同梱する                                                                                                                                         |
| `packages/office`                            | Soroe UI の見た目の Excel（xlsx）と Word（docx）のビューアー。ファイルは自前で読む                                                                                                                                                  |
| `packages/street-map`                        | 拡大して道まで見る地図と、場所を選ぶ欄。地図を描くのは MapLibre で、使う人が入れる                                                                                                                                                  |
| `packages/diagram`                           | Soroe UI の見た目の図のエディター。`.drawio` を読み書きする。`src/canvas` は図を知らない土台                                                                                                                                        |
| `packages/diagram-app`                       | 図のエディターを、Mac や Windows に入れて使うアプリにしたもの。サイトに置く（npm には出さない）                                                                                                                                     |
| `packages/ui-catalog`                        | デザインシステムのストーリーとドキュメント（配らない）                                                                                                                                                                              |
| `packages/addon-*`・`packages/eslint-plugin` | 本体と別に配るパッケージ                                                                                                                                                                                                            |
| `packages/dev-config`                        | lint と整形の決まり。soroe とほかのリポジトリ（okeru）が同じものを読む                                                                                                                                                              |
| `tests/`・`e2e/`                             | `bun test` の試験と、Playwright の試験                                                                                                                                                                                              |
| `examples/`・`bench/`・`site/`・`docs/`      | 例のカタログ、計測、ドキュメントのサイト、ドキュメント                                                                                                                                                                              |
| `scripts/`                                   | mise のタスクから起こすスクリプト                                                                                                                                                                                                   |

## 動く場所は 3 つ

本体のコードは、動く場所が 3 つに分かれる。**どこで動くファイルかを、置き場所で分かるようにする。**

| 動く場所                     | 何をするか                                                         | 主な置き場所                                                   |
| ---------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------- |
| サーバー側（Bun のプロセス） | CLI、設定、索引、ビルド、dev サーバー、`soroe test`、AI 向けの道具 | `src/` の話題のフォルダ                                        |
| マネージャー（外枠の画面）   | サイドバー、ツールバー、パネル                                     | `src/client/manager`、アドオンの `manager.ts`                  |
| プレビュー（iframe の中）    | ストーリーを描く、play を動かす、ドキュメントのページ              | `src/client/preview`・`src/renderers`、アドオンの `preview.ts` |

両方で動くもの（CSF の読み方、URL の args、状態の入れ物など）は、`node:*` も `document` も使わない小さいファイルにする。

## 決まり

どれも lint が落とす。括弧の中は `boundaries.ts` での名前。

1. **ブラウザーで動くコードに、サーバー側を混ぜない**（browser）。`src/client`・`src/renderers`・`src/addons`・
   `packages/ui`・`packages/icons`・`packages/charts`・`packages/maps`・`packages/markdown`・`packages/pdf`・`packages/model`・`packages/code`・`packages/office`・`packages/street-map`・`packages/diagram` から辿れるファイルは、`node:*`・`bun`・`Bun.*` を使わない。間に何ファイル挟んでも同じ。
   両方が使う関数にファイルの読み書きを足したくなったら、サーバー側だけのファイルに分ける。
2. **サーバー側は、画面のファイルを読まない**（server-client）。両方が使う名前や型は、画面の外の小さいファイルに出す。
3. **マネージャーとプレビューは、互いのファイルを読まない**（preview-manager・manager-preview）。別々の束（バンドル）に
   なるので、片方の状態がもう片方に入り込む。両方で使う部品は `src/client` の直下か、話題のフォルダに置く。
4. **本体が同梱のアドオンから読むのは `shared.ts` だけ**（core-addons）。テーマや言語のように本体と分け合う名前と型を
   `src/addons/<名前>/shared.ts` に置く。画面や動きは、アドオンが本体に登録する。
5. **同梱のアドオンは、外のアドオンと同じ入口から読む**（addons-internals）。`src/manager.ts`・`src/previewApi.ts` など、
   `package.json` の `exports` にある入口を使う。画面の中のファイルで読んでよいのは、`boundaries.ts` に並べた部品
   （`ui`・`store`・`registry` など）だけ。足りないものは入口に足す。外のアドオンにも同じことができるようになる。
6. **レンダラーは薄く保つ**（renderers）。画面・メタフレームワーク・アドオンを読まない。
7. **パッケージの境界**（design-system・packages-core・core-packages）。`packages/ui`・`packages/icons`・`packages/charts`・`packages/maps`・`packages/markdown`・`packages/pdf`・`packages/model`・`packages/code`・`packages/office`・`packages/street-map`・`packages/diagram` は本体を読まない。
   別に配るパッケージは、本体を `@soroe/soroe/...` から読む。本体は `packages/` を `#ui`・`#icons` などの別名から読む。
   Soroe UI は別のリポジトリに分けるので、本体が受け取るファイルは `scripts/takenUi.ts` が決め（package.json の `files` から取る）、受け取った分だけで本体が動くことを `mise run test:split` が確かめる。
   CSS の `@import` には別名が使えない（Bun はエラーにせず、読まないまま残す）。トークンは、`ownPath('#ui/tokens.css')` のように TypeScript の側から読む。
8. **層の向きを守る**（layers）。`src/` のフォルダには並びがあり、フォルダは自分より下の層だけを import する
   （下の「層」の節）。ファイルどうしの import の輪は 0 のまま保つ（cycles）。
9. **1 つのフォルダに直に置くのは 40 ファイルまで**（budgets）。超えたら、話題ごとのフォルダに分ける。

### `known`（いま破っている所）

どの決まりにも、いま破っている所の一覧（`known`）がある。新しく破ると落ち、直したのに一覧に残っていても落ちる。
**`known` には足さない。** 引っかかったら、決まりに合う置き場所か入口を選ぶ。フォルダの数の天井（`over`）も、下げるだけ。

## 層

`src/` のフォルダは下から上へ並んでいて、**上の層が下の層を読む。逆は読まない**（`import type` は数えない）。
並びは `boundaries.ts` の `LAYERS.order` に 1 つずつ書いてある。大きくは次の 6 段。

```text
 6  入口            cli  skills  dev  tools
 5  サーバー側の機能   testWidget  runner  saveStory  build  figma  review  config  visual  manifest  coverage
 4  コンパイル        vite  frameworks  plugins  styles
 3  画面            compat  addons  client/manager  client/preview  client/mdx
 2  ストーリーを動かす  indexer  project  search  renderers  angular  svelteCsf  story  docgen
 1  土台            client  options  bundler  mocking  testing  request  status  csf
    どこからでも読める   src/ の直下（types・guards・log・timeout・ownPaths と公開の入口）
```

層の向きには、例外が 2 つだけある。どちらも `LAYERS` に名前で書く。

- **アドオンの `shared.ts`**（`LAYERS.shared`）は、本体とアドオンの約束なので、どの層からも読める。
  `shared.ts` には、名前・型・小さい関数だけを置く。
- **別のプロセスで起こす入口**（`LAYERS.entries`。dev サーバーのプラグイン `vite/servePlugin.ts` と、ビルドのワーカー
  `vite/workerBuild.ts`）は、設定を自分で読むので、上の層を読める。入口は、ほかのファイルから import しない。

いま、逆向きの import は 0 件（`LAYERS.known` は空）。

| フォルダ                                        | 中身                                                                                                  |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `csf`                                           | CSF の読み方（実行せずに文字として読む）、args と URL、並び順                                         |
| `status`・`request`・`testing`・`mocking`       | 状態の入れ物、リクエストの検査、play の道具（spy・expect）、モジュールのモック                        |
| `bundler`                                       | Bun のバンドラーまわりの部品（コンパイルのキャッシュ、dev 用の bunfig、プラグインの土台）             |
| `options`                                       | 設定のうち、ブラウザーでも使う形（`defineConfig`、refs、タグ）                                        |
| `story`                                         | ストーリーを組み立てて動かす（compose、context、フック、portable stories、a11y の実行）               |
| `docgen`・`svelteCsf`・`angular`・`renderers`   | props の読み取り、`*.stories.svelte`、Angular の部品、フレームワークごとの描画                        |
| `indexer`・`project`・`search`                  | 索引（index.json）、プロジェクトの git と import の関係、検索の言葉                                   |
| `client/*`・`addons`・`compat`                  | 画面（マネージャー・プレビュー・Controls の表・MDX の JSX）、同梱のアドオン、Storybook のアドオン互換 |
| `styles`・`plugins`・`frameworks`・`vite`       | Sass などと `.vue`・`.svelte` のコンパイル、メタフレームワーク、Vite の設定                           |
| `config`                                        | `soroe.config.*` を読んで、全部の機能の設定を 1 つにまとめる                                          |
| `build`・`runner`・`visual`・`coverage`         | 静的ビルド、`soroe test`、見た目の試験、カバレッジ                                                    |
| `manifest`・`review`・`saveStory`・`testWidget` | AI 向けのマニフェスト、変更の比較、ストーリーの保存、サイドバーからの試験                             |
| `dev`・`tools`・`skills`・`cli`                 | dev サーバー、AI 向けの道具（MCP）、スキル、CLI のコマンド                                            |

### マネージャーの中（`src/client/manager`）

マネージャーは、画面の場所ごとのフォルダに分ける。直下は、全部の場所が使う土台だけ（起動、状態、URL、アドオンの登録、API）。

| フォルダ   | 中身                                                             |
| ---------- | ---------------------------------------------------------------- |
| `sidebar`  | サイドバーの木、行のメニュー、refs、ストーリーを作るダイアログ   |
| `search`   | 検索、本文の検索の結果、タグの絞り込み                           |
| `toolbar`  | ツールバーと、そこに並ぶ道具                                     |
| `canvas`   | ストーリーを映す枠（ビューポート、デバイスの枠、グリッド、輪郭） |
| `panels`   | 下のパネル（タブ、Controls、Interactions、a11y、保存）           |
| `testing`  | サイドバーからの試験と、その結果                                 |
| `review`   | 変更の一覧、前後の比較、レビュー                                 |
| `grid`     | コンポーネントを並べて見るページ                                 |
| `settings` | 設定のページ、ショートカット、言語、テーマ                       |

## 新しいファイルの置き場所

- `src/` の直下にはファイルを足さない。直下は、`package.json` の `exports` にある公開の入口（`index`・`manager`・`previewApi`・
  `test`・`cli` など）と、どこからも読まれる `types`・`guards`・`log`・`timeout`・`ownPaths` だけ。
- 話題のフォルダは、サーバー側と画面側の両方のファイルを持ってよい。ただし画面の部品そのものは `src/client` に置く。
- 新しいフォルダを作ったら、`LAYERS.order` の、読む相手より後ろ・読まれる相手より前に足す。
- 下の層から上の層の部品が要るときは、その部品が小さければ下の層へ移す。大きければ、上の層から引数で渡す。

ファイルを動かすときは `mise run move -- <今の場所> <新しい場所>` を使う。import、`package.json` の `exports`、設定、
ドキュメントに書いたパスまで一緒に直す。

## 試験の置き場所（`tests/`）

試験は、確かめる相手と同じ話題のフォルダに入れる。`tests/` の直下に `*.test.ts` を置くと `lint:arch` が落ちる（places）。
直下にあるのは、試験どうしで使う補助（`dom.ts`・`helpers.ts`・`chrome.ts` など）と、手で起こすスクリプトだけ。

| フォルダ                             | 確かめる相手                                                      |
| ------------------------------------ | ----------------------------------------------------------------- |
| `manager`・`preview`・`docs`         | マネージャーの画面、プレビュー、ドキュメントのページと MDX        |
| `addons`・`compat`                   | 同梱のアドオンと `packages/addon-*`、Storybook のアドオン互換     |
| `ui`                                 | デザインシステム（`packages/ui`）を本体の画面から使う所           |
| `story`・`indexer`・`docgen`         | ストーリーを動かす仕組み、CSF と索引、props の読み取り            |
| `renderers`・`frameworks`・`angular` | フレームワークごとの描画、メタフレームワークとコンパイル、Angular |
| `build`・`dev`・`runner`・`tools`    | 設定と CLI とビルド、dev サーバー、`soroe test`、AI 向けの道具    |
| `repo`                               | リポジトリの決まり（構成、公開物、リリース、サイト）              |
| `oracles`                            | どんな入力でも守る約束（CLAUDE.md）                               |
| `fixtures`                           | 試験が読むファイル                                                |

数が多いフォルダは、中をもう 1 段分けてある。1 つのフォルダは 45 ファイルまでで、超えると `lint:arch` が落ちる（budgets）。

- `manager`・`addons`・`frameworks`: `src/client/manager` のフォルダ、アドオン、フレームワークの名前と同じ（`tests/manager/sidebar`、
  `tests/addons/compose`、`tests/frameworks/nextjs` など。`vite` は `src/vite`）。
- `ui`: 部品の種類。`base`（土台・トークン・`UiProvider`・ボタン）、`app`（ページの枠・メニュー・案内）、`forms`（入力と選ぶ欄、日付、時計）、
  `data`（表・一覧・予定・ドラッグ）、`chat`（会話と録音）、`files`（ファイルとコメント）、`media`（画像・カメラ・再生）、
  `cards`（手で回すカードとサイコロ）、`frame`（iframe とコードの実行）。
- `oracles`: `catalog`（本体）、`ui`（Soroe UI とチャートと地図）、`viewers`（ファイルのビューアーとエディター）、`diagram`（図のエディター）。
  使う補助（`oracle.ts`・`unsafeTexts.ts`）は直下に置く。

試験の中で自分の場所からパスを作るとき（`join(import.meta.dir, '../..')`）は、フォルダの深さに合わせる。

## コードの形で決めたこと

フォルダの置き場所とは別に、コードの中身を見て決めたことです（2026-12-23）。

### 直した所

- **レンダラーの約束は型で確かめる。** レンダラーは決まった名前の export（`src/types.ts` の `RendererModule`）で読まれるので、渡し忘れたフックは何も言わずに無視される。`tests/renderers/rendererContract.test.ts` が、同梱のレンダラーぜんぶを型で確かめる。レンダラーやフックを足すときは、この試験の一覧にも足す。
- **dev サーバーは、状態・配信・作り直しに分ける。** 状態は `DevState`（`src/dev/rebuild.ts`）の 1 つにまとめる。ファイルが変わったときの作り直しは `rebuilder` がして、`src/dev/server.ts` は配信だけをする。
- **`soroe test` は、1 つのストーリーの検査と、順番待ちを分ける。** 1 つのストーリーの検査は `src/runner/storyCheck.ts`、ページへの割り振りと結果の集計は `src/runner/runner.ts`。
- **サーバーが書く HTML のエスケープは `src/request/escapeHtml.ts` の 1 つ。**

### 直さずに残した所と、その理由

| 残したもの                                                                           | 理由                                                                                                                                                    |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| マネージャーの画面にある、モジュール直下の `let`（79 ファイル）                      | 画面は 1 つしか作らないので、今は困らない。その画面に機能を足すときに、ストア（`src/client/manager/store.ts`）へ移す                                    |
| 長い関数（`createController`・`installHighlights`・`gridFrames`・`testWidget` など） | 1 つの画面や 1 つの仕組みを閉じ込めた関数で、外から読むのは返り値だけ。分けると、同じ変数を引数で渡し回すだけになる。中を変える PR で、その部分を分ける |
| `packages/ui` の大きい部品                                                           | デザインシステムの決まり（`packages/ui-catalog/dom/docs/Rules.mdx`）で見る                                                                              |
| パッケージごとの `isRecord`（アドオン 6 つ）                                         | 3 行のために、本体の export を増やさない。公開するパッケージ同士は、公開した入口だけで繋ぐ                                                              |
| `src/build/managerHtml.ts` の `escapeHtml`                                           | 単引用符の属性の中にも書くので、数字の参照（`&#39;`）にする別物                                                                                         |
| `bench/` を型検査と lint に入れること                                                | 測るときにだけ入れる外のパッケージを読むので、今のままでは 171 件の型エラーになる。測定の作業と一緒に直す                                               |
