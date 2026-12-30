# 構成（アーキテクチャ）

どこに何があり、どのファイルが何を読んでよいかの決まり。決まりは `mise run lint:arch`（npm の `@aozame/dev-tools`）が
import を辿って確かめる。中身は `dev-tools.config.ts` に 1 か所で書いてある。

## リポジトリの地図

| 場所                                         | 中身                                                                                                                                                                                             |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `bin/`                                       | npm などで入れた人の手元で Node が動かす起動シム。bun を探して `src/cli.ts` を起こす                                                                                                             |
| `src/`                                       | 本体（`@soroe/soroe`）。ビルドせず、TypeScript のまま配る                                                                                                                                        |
| `vendor/`                                    | 本体に入れて配る外のライブラリ。`scripts/vendor.ts` が束ねる（git に入れない）。画面の部品・アイコン・トークンは Najimu（`@najimu/*`）のもので、使う分だけが `vendor/ui/` に入る（`docs/UI.md`） |
| `packages/addon-*`・`packages/eslint-plugin` | 本体と別に配るパッケージ                                                                                                                                                                         |
| `tests/`・`e2e/`                             | `bun test` の試験と、Playwright の試験                                                                                                                                                           |
| `examples/`・`bench/`・`site/`・`docs/`      | 例のカタログ、計測、ドキュメントのサイト、ドキュメント                                                                                                                                           |
| `scripts/`                                   | mise のタスクから起こすスクリプト                                                                                                                                                                |

## `src/` は 5 つの段

本体のコードは、**どこで動くか**で 5 つのフォルダに分ける。上の段が下の段を読み、逆は読まない。

```text
 server    Bun で動く機能。CLI、設定、dev サーバー、ビルド、soroe test、AI 向けの道具
 compile   Bun のバンドラーに渡す変換。索引、docgen、Sass・.vue・.svelte、メタフレームワーク、Vite
 ui        ブラウザーの画面。マネージャー（外枠）、プレビュー（iframe の中）、同梱のアドオン
 story     ストーリーを組み立てて動かす。Bun とブラウザーの両方で動く
 shared    どちらでも使う型・モデル・小さい関数
```

`ui` と、Bun の側（`compile`・`server`）は、互いに読まない。両方が使う名前や型は `shared` に、ストーリーを動かす仕組みは
`story` に置く。

`src/` の直下にあるのは、`package.json` の `exports` にある公開の入口（`index.ts`・`manager.ts`・`previewApi.ts`・`test.ts`
など）と `cli.ts` だけ。使う人は `@soroe/soroe/...` の名前で読むので、5 つの段の中でファイルを動かしても、使う人の import は変わらない。

### どこに置くか

上から順に当てはめて、最初に当たった所に置く。

1. 画面を描く、または `document` に触る → `ui`
2. ストーリーを組み立てる・動かす・描く → `story`
3. Bun のバンドラーのプラグインか、そこから呼ばれる変換 → `compile`
4. ほかに `node:*` か `Bun.*` を使う → `server`
5. 2 つ以上の段が使う、型・モデル・計算だけの関数 → `shared`

1 つの段だけが使うものは、`shared` ではなくその段に置く。

## 決まり

どれも lint が落とす。括弧の中は `dev-tools.config.ts` での名前。

1. **ブラウザーで動くコードに、Bun の側を混ぜない**（browser）。`src/ui`・`src/story/renderers` から辿れるファイルは、
   `node:*`・`bun`・`Bun.*` を使わない。間に何ファイル挟んでも同じ。
   両方が使う関数にファイルの読み書きを足したくなったら、Bun の側だけのファイルに分ける。
2. **画面と Bun の側は、互いのファイルを読まない**（ui-bun・bun-ui）。両方が使う名前や型は `src/shared` に出す。
   `src/cli.ts` のような直下の入口や、`src/shared`・`src/story` でも、Node・Bun の API を使うファイルは画面を読まない（server-ui）。
3. **マネージャーとプレビューは、互いのファイルを読まない**（preview-manager・manager-preview）。別々の束（バンドル）に
   なるので、片方の状態がもう片方に入り込む。両方で使う部品は `src/ui/common` に置く。
4. **本体が同梱のアドオンから読むのは `shared.ts` だけ**（core-addons）。テーマや言語のように本体と分け合う名前と型を
   `src/ui/addons/<名前>/shared.ts` に置く。画面や動きは、アドオンが本体に登録する。
5. **同梱のアドオンは、外のアドオンと同じ入口から読む**（addons-internals）。`src/manager.ts`・`src/previewApi.ts` など、
   `package.json` の `exports` にある入口を使う。画面の中のファイルで読んでよいのは、`dev-tools.config.ts` に並べた部品
   （`ui`・`state`・`registry` など）だけ。足りないものは入口に足す。外のアドオンにも同じことができるようになる。
6. **レンダラーは薄く保つ**（renderers）。画面・メタフレームワーク・アドオンを読まない。
7. **パッケージの境界**（packages-core・core-packages）。別に配るパッケージは、本体を `@soroe/soroe/...` から読む。
   本体は `packages/` を読まない。画面の部品は `#ui`・`#ui/jsx` などの別名（`vendor/ui/`）から読む。CSS の `@import` には別名が使えない（Bun はエラーにせず、読まないまま残す）。トークンは、`ownPath('#ui/tokens.css')` のように TypeScript の側から読む。
8. **層の向きを守る**（layers）。段どうしにも、段の中のフォルダにも並びがあり、自分より下だけを import する
   （下の「段の中の並び」の節）。ファイルどうしの import の輪は 0 のまま保つ（cycles）。
9. **1 つのフォルダに直に置くのは 40 ファイルまで**（budgets）。超えたら、話題ごとのフォルダに分ける。
10. **段の直下にはファイルを置かない**（places）。`src/shared` の `types`・`guards`・`log`・`timeout`・`ownPaths` だけは直下に置く。

### `known`（いま破っている所）

どの決まりにも、いま破っている所の一覧（`known`）がある。新しく破ると落ち、直したのに一覧に残っていても落ちる。
**`known` には足さない。** 引っかかったら、決まりに合う置き場所か入口を選ぶ。フォルダの数の天井（`over`）も、下げるだけ。

## 段の中の並び

段の中のフォルダにも並びがあり、**後ろのフォルダが前のフォルダを読む。逆は読まない**（`import type` は数えない）。
並びは `dev-tools.config.ts` の `LAYERS` に書いてある。下の表は、その並びの順。

例外が 2 つだけある。どちらも `dev-tools.config.ts` に名前で書く。

- **アドオンの `shared.ts`**（`SHARED`）は、本体とアドオンの約束なので、どの段からも読める。
  `shared.ts` には、名前・型・小さい関数だけを置く。
- **別のプロセスで起こす入口**（`ENTRIES`。dev サーバーのプラグイン `src/compile/vite/servePlugin.ts` と、ビルドのワーカー
  `src/compile/vite/workerBuild.ts`）は、設定を自分で読むので、`server` を読める。入口は、ほかのファイルから import しない。

いま、逆向きの import は 0 件（どの `known` も空）。

### `src/shared`

| フォルダ    | 中身                                                                                               |
| ----------- | -------------------------------------------------------------------------------------------------- |
| `model`     | 外から来るデータを確かめるモデルの部品（docs/DATA.md）。Valibot はここと、話題ごとのモデルから読む |
| `csf`       | CSF の読み方（実行せずに文字として読む）、args と URL、並び順                                      |
| `docgen`    | 読み取った props の形と、そこから作る argTypes                                                     |
| `status`    | ストーリーの状態の入れ物と、試験の結果の形                                                         |
| `channel`   | マネージャーとプレビューのあいだのメッセージと、値の送り方                                         |
| `request`   | リクエストの検査のうち、Bun でなくても動くもの                                                     |
| `viewport`  | デバイスの一覧と、ビューポートの設定の形                                                           |
| `options`   | 設定のうち、ブラウザーでも使う形（`defineConfig`、refs、タグ）と、カタログの索引・レビューのモデル |
| `published` | 公開したカタログのマニフェストを読み、コンポーネントの説明・props・コードを文字にする              |
| `search`    | 検索の言葉                                                                                         |

### `src/story`

| フォルダ               | 中身                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------- |
| `testing`・`mocking`   | play の道具（spy・expect）、モジュールのモックのうちストーリーと一緒に動く側            |
| `run`                  | ストーリーを組み立てて動かす（compose、context、フック、portable stories、a11y の実行） |
| `svelteCsf`・`angular` | `*.stories.svelte` と Angular の、ストーリーと一緒に動く側                              |
| `renderers`            | フレームワークごとの描画                                                                |

### `src/ui`

| フォルダ   | 中身                                                               |
| ---------- | ------------------------------------------------------------------ |
| `locales`  | 画面の言葉（日本語・中国語）                                       |
| `common`   | マネージャーとプレビューの両方が使う部品                           |
| `controls` | Controls の表と入力                                                |
| `mdx`      | MDX の JSX                                                         |
| `preview`  | iframe の中。ストーリーを描く、play を動かす、ドキュメントのページ |
| `manager`  | 外枠の画面                                                         |
| `addons`   | 同梱のアドオン                                                     |
| `compat`   | Storybook のアドオンが読む名前の代わり                             |

### `src/compile`

| フォルダ               | 中身                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| `mocking`              | モジュールのモックに差し替えるプラグイン                                                  |
| `bundler`              | Bun のバンドラーまわりの部品（コンパイルのキャッシュ、dev 用の bunfig、プラグインの土台） |
| `docgen`               | コンポーネントのファイルから props を読み取る                                             |
| `svelteCsf`・`angular` | `*.stories.svelte` と Angular のコンパイル                                                |
| `indexer`              | 索引（index.json）と、MDX のコンパイル                                                    |
| `styles`・`plugins`    | Sass などと、`.vue`・`.svelte`・Angular のプラグイン                                      |
| `compat`               | Storybook のパッケージの名前を Soroe に向けるプラグイン                                   |
| `frameworks`           | メタフレームワーク（Next.js・Nuxt・SvelteKit・Astro・TanStack・React Router）             |
| `vite`                 | プロジェクトの Vite の設定                                                                |

### `src/server`

| フォルダ                                  | 中身                                                         |
| ----------------------------------------- | ------------------------------------------------------------ |
| `request`・`status`                       | リクエストの検査（トークン、MCP）、状態の受け渡し            |
| `project`                                 | プロジェクトの git と import の関係                          |
| `coverage`・`manifest`・`visual`          | カバレッジ、AI 向けのマニフェスト、見た目の試験              |
| `config`                                  | `soroe.config.*` を読んで、全部の機能の設定を 1 つにまとめる |
| `review`・`build`・`runner`・`testWidget` | 変更の比較、静的ビルド、`soroe test`、サイドバーからの試験   |
| `tools`・`dev`・`skills`・`cli`           | AI 向けの道具（MCP）、dev サーバー、スキル、CLI のコマンド   |

### マネージャーの中（`src/ui/manager`）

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

- `src/` の直下と、段の直下にはファイルを足さない。上の「どこに置くか」で段を選び、話題のフォルダに入れる。
- 新しいフォルダを作ったら、`LAYERS` のその段の並びの、読む相手より後ろ・読まれる相手より前に足す。
- 下の層から上の層の部品が要るときは、その部品が小さければ下の層へ移す。大きければ、上の層から引数で渡す。
- 同じ話題が 2 つの段にあってよい（`docgen`・`mocking`・`request` など）。動く場所が違う部分だけを分け、同じ名前にする。

ファイルを動かすときは `mise run move -- <今の場所> <新しい場所>` を使う。import、`package.json` の `exports`、設定、
ドキュメントに書いたパスまで一緒に直す。

## 試験の置き場所（`tests/`）

試験は、確かめる相手と同じ話題のフォルダに入れる。`tests/` の直下にファイルを置くと `lint:arch` が落ちる（places）。

| フォルダ                             | 確かめる相手                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `manager`・`preview`・`docs`         | マネージャーの画面、プレビュー、ドキュメントのページと MDX                                        |
| `addons`・`compat`                   | 同梱のアドオンと `packages/addon-*`、Storybook のアドオン互換                                     |
| `ui`                                 | Najimu のトークン・書体と、同じ値を書いている所のつき合わせ、画面の言葉                           |
| `story`・`indexer`・`docgen`         | ストーリーを動かす仕組み、CSF と索引、props の読み取り                                            |
| `renderers`・`frameworks`・`angular` | フレームワークごとの描画、メタフレームワークとコンパイル、Angular                                 |
| `build`・`dev`・`runner`・`tools`    | 設定と CLI とビルド、dev サーバー、`soroe test`、AI 向けの道具                                    |
| `repo`                               | リポジトリの決まり（構成、公開物、リリース、サイト）                                              |
| `oracles`                            | どんな入力でも守る約束（CLAUDE.md）                                                               |
| `fixtures`                           | 試験が読むファイル                                                                                |
| `support`                            | 試験どうしで使う補助（`dom.ts`・`helpers.ts`・`chrome.ts` など）                                  |
| `checks`                             | `bun test` では回さず、mise のタスクから起こす確かめ（npm での導入、配る型、配る大きさ、OS など） |

数が多いフォルダは、中をもう 1 段分けてある。1 つのフォルダは 45 ファイルまでで、超えると `lint:arch` が落ちる（budgets）。

- `manager`・`addons`・`frameworks`: `src/ui/manager` のフォルダ、アドオン、フレームワークの名前と同じ（`tests/manager/sidebar`、
  `tests/addons/compose`、`tests/frameworks/nextjs` など。`vite` は `src/compile/vite`）。
- `oracles`: `catalog`（本体）。
  使う補助（`oracle.ts`）は直下に置く。

試験の中で自分の場所からパスを作るとき（`join(import.meta.dir, '../..')`）は、フォルダの深さに合わせる。

## スクリプトの置き場所（`scripts/`）

直下にあるのは `site.ts`（サイトを作る）と `vendor.ts`（同梱するライブラリを束ねる）だけ。この 2 つは、ほかの commit やタグの
作業ツリーでも同じパスで起こすので、動かさない（`scripts/site/siteChannels.ts`・`scripts/ci/visualAgainstBase.ts`）。
ほかは話題のフォルダに入れる。直下にファイルを足すと `lint:arch` が落ちる（places）。

| フォルダ    | 中身                                                                            |
| ----------- | ------------------------------------------------------------------------------- |
| `release`   | 版上げと npm への公開、公開物に入れる package.json と型の宣言                   |
| `ci`        | PR の見る重さ、画面写真と見た目の差分、CI のランナーの用意                      |
| `site`      | サイトのチャンネル、例のカタログ、PR のプレビュー                               |
| `docs`      | ドキュメントのサンプルの検査、訳の具合、日本語の検査                            |
| `media`     | README とガイドに載せる画面写真と動画                                           |
| `projects`  | 本物の Next.js・SvelteKit・Astro・Nuxt・Vite を入れたプロジェクトで確かめるもの |
| `storybook` | Storybook のライブラリとのつき合わせ                                            |
| `vendor`    | `vendor/` に束ねる入口                                                          |
| `lint`      | このリポジトリだけの lint の決まり                                              |

## コードの形で決めたこと

フォルダの置き場所とは別に、コードの中身を見て決めたことです（2026-12-23）。

### 直した所

- **レンダラーの約束は型で確かめる。** レンダラーは決まった名前の export（`src/shared/types.ts` の `RendererModule`）で読まれるので、渡し忘れたフックは何も言わずに無視される。`tests/renderers/rendererContract.test.ts` が、同梱のレンダラーぜんぶを型で確かめる。レンダラーやフックを足すときは、この試験の一覧にも足す。
- **dev サーバーは、状態・配信・作り直しに分ける。** 状態は `DevState`（`src/server/dev/rebuild.ts`）の 1 つにまとめる。ファイルが変わったときの作り直しは `rebuilder` がして、`src/server/dev/server.ts` は配信だけをする。
- **`soroe test` は、1 つのストーリーの検査と、順番待ちを分ける。** 1 つのストーリーの検査は `src/server/runner/storyCheck.ts`、ページへの割り振りと結果の集計は `src/server/runner/runner.ts`。
- **サーバーが書く HTML のエスケープは `src/shared/request/escapeHtml.ts` の 1 つ。**

### 直さずに残した所と、その理由

| 残したもの                                                                           | 理由                                                                                                                                                    |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| マネージャーの画面にある、モジュール直下の `let`（79 ファイル）                      | 画面は 1 つしか作らないので、今は困らない。その画面に機能を足すときに、ストア（`src/ui/manager/store.ts`）へ移す                                        |
| 長い関数（`createController`・`installHighlights`・`gridFrames`・`testWidget` など） | 1 つの画面や 1 つの仕組みを閉じ込めた関数で、外から読むのは返り値だけ。分けると、同じ変数を引数で渡し回すだけになる。中を変える PR で、その部分を分ける |
| パッケージごとの `isRecord`（アドオン 6 つ）                                         | 3 行のために、本体の export を増やさない。公開するパッケージ同士は、公開した入口だけで繋ぐ                                                              |
| `src/server/build/managerHtml.ts` の `escapeHtml`                                    | 単引用符の属性の中にも書くので、数字の参照（`&#39;`）にする別物                                                                                         |
| `bench/` を型検査と lint に入れること                                                | 測るときにだけ入れる外のパッケージを読むので、今のままでは 171 件の型エラーになる。測定の作業と一緒に直す                                               |
