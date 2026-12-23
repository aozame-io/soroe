# 構成（アーキテクチャ）

どこに何があり、どのファイルが何を読んでよいかの決まり。決まりは `mise run lint:arch`（`scripts/architecture.ts`）が
import を辿って確かめる。中身は `scripts/architecture/boundaries.ts` に 1 か所で書いてある。

## リポジトリの地図

| 場所                                         | 中身                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------ |
| `bin/`                                       | npm などで入れた人の手元で Node が動かす起動シム。bun を探して `src/cli.ts` を起こす |
| `src/`                                       | 本体（`@soroe/soroe`）。ビルドせず、TypeScript のまま配る                            |
| `packages/ui`・`packages/icons`              | Soroe の画面のデザインシステムとアイコン。Soroe の外でも使えるパッケージ             |
| `packages/ui-catalog`                        | デザインシステムのストーリーとドキュメント（配らない）                               |
| `packages/addon-*`・`packages/eslint-plugin` | 本体と別に配るパッケージ                                                             |
| `tests/`・`e2e/`                             | `bun test` の試験と、Playwright の試験                                               |
| `examples/`・`bench/`・`site/`・`docs/`      | 例のカタログ、計測、ドキュメントのサイト、ドキュメント                               |
| `scripts/`                                   | mise のタスクから起こすスクリプト                                                    |

## 動く場所は 3 つ

本体のコードは、動く場所が 3 つに分かれる。**どこで動くファイルかを、置き場所で分かるようにする。**

| 動く場所                     | 何をするか                                                         | 主な置き場所                                                                     |
| ---------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| サーバー側（Bun のプロセス） | CLI、設定、索引、ビルド、dev サーバー、`soroe test`、AI 向けの道具 | `src/` の話題のフォルダ                                                          |
| マネージャー（外枠の画面）   | サイドバー、ツールバー、パネル                                     | `src/client/manager`、アドオンの `manager.ts`                                    |
| プレビュー（iframe の中）    | ストーリーを描く、play を動かす、ドキュメントのページ              | `src/client/preview`・`src/client/mdx`・`src/renderers`、アドオンの `preview.ts` |

両方で動くもの（CSF の読み方、URL の args、状態の入れ物など）は、`node:*` も `document` も使わない小さいファイルにする。

## 決まり

どれも lint が落とす。括弧の中は `boundaries.ts` での名前。

1. **ブラウザーで動くコードに、サーバー側を混ぜない**（browser）。`src/client`・`src/renderers`・`src/addons`・
   `packages/ui`・`packages/icons` から辿れるファイルは、`node:*`・`bun`・`Bun.*` を使わない。間に何ファイル挟んでも同じ。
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
7. **パッケージの境界**（design-system・packages-core・core-packages）。`packages/ui` と `packages/icons` は本体を読まない。
   別に配るパッケージは、本体を `@soroe/soroe/...` から読む。本体は `packages/` を `#ui`・`#icons` などの別名から読む。
8. **import を輪にしない**（cycles）。ファイルどうしの輪は 0 のまま保つ。`src/` の直下のフォルダどうしも、片方からだけ読む
   （folders）。
9. **1 つのフォルダに直に置くのは 40 ファイルまで**（budgets）。超えたら、話題ごとのフォルダに分ける。

### `known`（いま破っている所）

どの決まりにも、いま破っている所の一覧（`known`）がある。新しく破ると落ち、直したのに一覧に残っていても落ちる。
**`known` には足さない。** 引っかかったら、決まりに合う置き場所か入口を選ぶ。フォルダの数の天井（`over`）も、下げるだけ。

## 新しいファイルの置き場所

`src/` の直下には、もうファイルを足さない（数の天井で落ちる）。直下に残すのは、`package.json` の `exports` にある公開の入口と、
どこからも読まれる `types.ts`・`guards.ts`・`ownPaths.ts`・`log.ts`・`timeout.ts` だけにしていく。

話題のフォルダは、サーバー側と画面側の両方のファイルを持ってよい（`src/search`・`src/testWidget` がその形）。
ただし画面の部品そのものは `src/client` に置く。

| 話題                         | フォルダ       | いま直下にあって、ここへ移すファイル                                                                                                                                                                      |
| ---------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CLI の入口と出力             | `src/cli/`     | `cli`・`cliOptions`・`cliUrls`・`init`・`initAddon`                                                                                                                                                       |
| 設定を読む                   | `src/config/`  | `config`・`userConfig`・`define`・`storiesSpec`・`tagsOptions`・`frameworkOptions`・`detectRenderer`・`addonResolve`・`addonEntries`・`autoRefs`・`refs`・`docsStories`                                   |
| CSF の読み方と URL           | `src/csf/`     | `csf*`・`factoryTags`・`annotations`・`argTypes`・`storySort`・`storyLinks`・`urlArgs`・`urlArgTypes`                                                                                                     |
| 索引を作る                   | `src/indexer/` | `indexer`・`csfIndexer`・`customIndexer`・`markdownDocs`・`mdx`・`storySources`                                                                                                                           |
| 静的ビルド                   | `src/build/`   | `builder`・`static`・`staticDirs`・`compileCache`・`buildError`・`assetUrls`・`managerHtml`・`iframe`・`axeFilePlugin`                                                                                    |
| dev サーバー                 | `src/dev/`     | `server*`・`serveStatic`・`dev*`・`openInEditor`・`watch*`・`storyHot*`・`change*`                                                                                                                        |
| ストーリーを組み立てて動かす | `src/story/`   | `compose`・`storyContext`・`mountUtils`・`previewHooks`・`projectAnnotations`・`portable`・`makeDecorator`・`simulatePageLoad`・`rendererOptions`・`storyRun`・`storyTest`・`litMarkup`・`addon`・`sb`    |
| play の道具                  | `src/testing/` | `spy`・`fn`・`testExpect`・`testing`・`instrument`・`isVisualTest`                                                                                                                                        |
| `soroe test`                 | `src/runner/`  | `runner*`・`timeout`                                                                                                                                                                                      |
| 見た目の試験                 | `src/visual/`  | `visual*`・`imageDiff`・`png`                                                                                                                                                                             |
| 状態（ステータス）           | `src/status/`  | `statusStore`・`statusPatch`                                                                                                                                                                              |
| ほかの話題                   | 今あるフォルダ | `addons`・`angular`・`compat`・`coverage`・`docgen`・`frameworks`・`manifest`・`mocking`・`plugins`・`renderers`・`review`・`saveStory`・`search`・`skills`・`styles`・`svelteCsf`・`testWidget`・`tools` |

ファイルを動かすときは `mise run move -- <今の場所> <新しい場所>` を使う。import、`package.json` の `exports`、設定、
ドキュメントに書いたパスまで一緒に直す。

## これから直す所

- `src/` の直下の約 100 ファイルを、上の表のフォルダへ移す。開いている PR とぶつかるので、まとめて 1 回で動かす
- `src/client/manager`（約 150 ファイル）を、サイドバー・パネル・試験・レビューなどのフォルダに分ける
- `tests/`（約 310 ファイル）を、`src/` と同じ話題のフォルダに分ける
- `known` に残っている逆向きの import を減らす
