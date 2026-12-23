# CLI

```text
soroe <command> [options]
```

`bunx soroe`、`npx soroe`、`pnpm exec soroe`、`yarn soroe` のどれかで実行します。

| コマンド                 | 働き                                                                                                                                                                                                         |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `dev`                    | 変更をその場で反映する開発サーバーを起動する（既定のコマンド）                                                                                                                                               |
| `build`                  | 静的なカタログを `--out`（既定 `catalog-static`）にビルドする                                                                                                                                                |
| `preview`                | ビルドしたカタログを、ホスティングで使うべきキャッシュヘッダー付きで配信する                                                                                                                                 |
| `test [text]`            | すべてのストーリーをヘッドレス Chrome で描画し、play 関数と a11y の検査を実行する。失敗したら 1 で終了。`text` はストーリーの id かタイトルで絞り込む。どのストーリーにも当たらない `text` も 1 で終了       |
| `index`                  | ストーリーの index（`index.json`）を標準出力に出す                                                                                                                                                           |
| `figma pull`             | ストーリーに書かれた Figma のフレームを、デザインパネル用の SVG ファイルとして静的フォルダに保存する。`-o <dir>` でフォルダを指定する（[デザイン](../addons/bundled/design.md#frames-saved-in-the-catalog)） |
| `mcp <url \| folder>`    | 公開済みまたはビルド済みのカタログ向けの、stdio の MCP サーバー（[MCP サーバー](../ai/mcp.md#a-built-catalog)）                                                                                              |
| `skills [id]`            | AI エージェント向けのスキルを出力する。`skills install` は、スキルと `AGENTS.md` の節を書き出す（[エージェントスキル](../ai/skills.md)）                                                                     |
| `tools [toolset] [tool]` | AI エージェント向けのツール: ストーリーから作ったコンポーネントのドキュメント（[エージェント向けツール](../ai/tools.md)）                                                                                    |
| `init`                   | 設定・プレビューファイル・例のストーリーを書き出す                                                                                                                                                           |
| `init addon [name]`      | ローカルのアドオンを `addons/<name>/` に書き出す                                                                                                                                                             |

| オプション                   | 対象               | 意味                                                                                                                                                                                                                                                            |
| ---------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--cwd <dir>`                | すべて             | プロジェクトのルート（既定は現在のフォルダ）                                                                                                                                                                                                                    |
| `-c, --config-dir <dir>`     | `init` 以外        | `soroe.config.*`・`preview.*`・`manager.*` のあるフォルダ（[下記](#a-config-folder)）                                                                                                                                                                           |
| `-p, --port <n>`             | `dev`、`preview`   | ポート（既定は 6006 か、設定の `port`）                                                                                                                                                                                                                         |
| `--host <host>`              | `dev`、`preview`   | 待ち受けるホスト名（既定 `localhost`）。届くほかのマシンは、ユーザーと同じことができる（[セキュリティ](./main-config.md#security)）                                                                                                                             |
| `-o, --out <dir>`            | `build`、`preview` | 出力フォルダ。`build` が書き出し、`preview` が配信する（既定は `catalog-static` か、設定の `outDir`）。`--output-dir` も同じ。`build` は、プロジェクト自身、ストーリーのファイル、`staticDirs` のフォルダを含むフォルダを断る。最初に出力フォルダを空にするため |
| `--renderer <name>`          | すべて             | `renderer` を上書きする                                                                                                                                                                                                                                         |
| `--open`                     | `dev`、`preview`   | ブラウザーを開く                                                                                                                                                                                                                                                |
| `--initial-path <path>`      | `dev`、`preview`   | `--open` が最初に開くページ。例: `/docs/intro--docs`                                                                                                                                                                                                            |
| `--exact-port`               | `dev`              | ポートが使用中なら失敗する（既定では次の空きポートを使う）                                                                                                                                                                                                      |
| `--https`                    | `dev`、`preview`   | HTTPS で配信する。`--ssl-cert <file>` と `--ssl-key <file>`（必要なら `--ssl-ca <file>`）を付ける                                                                                                                                                               |
| `--docs`                     | `dev`、`build`     | サイドバーにドキュメントページだけを出す（`docs.docsMode`）                                                                                                                                                                                                     |
| `--preview-only`             | `dev`、`build`     | カタログの UI 無しでキャンバスだけにする（[下記](#preview-only)）                                                                                                                                                                                               |
| `--compare <url>`            | `dev`、`build`     | ストーリーを、このアドレスのカタログと変更前後で比べる（[変更前後の比較](../sharing/compare.md)）                                                                                                                                                               |
| `--review <ref>`             | `build`            | この git の ref から変わったストーリーを並べたページを付ける（[変更前後の比較](../sharing/compare.md#the-stories-that-changed)）                                                                                                                                |
| `--mcp <host>`               | `build`            | このホスティングで `/mcp` に応える関数を付ける。`cloudflare`（[MCP サーバー](../ai/mcp.md#a-built-catalog)）                                                                                                                                                    |
| `--test`                     | `build`            | ドキュメントページと docgen を省く。テストだけに使うカタログ向け（設定の `build.test`）                                                                                                                                                                         |
| `--check`                    | `build`            | カタログをビルドできるかだけを確かめ、出力は書かない（[下記](#check-the-build)）                                                                                                                                                                                |
| `--ci`                       | `dev`、`preview`   | CI モード。ブラウザーを決して開かない                                                                                                                                                                                                                           |
| `--smoke-test`               | `dev`              | サーバーが起動したら終了する。0、またはストーリーの index に失敗したら 1                                                                                                                                                                                        |
| `--stats-json [dir]`         | `build`            | プレビューの Bun のバンドルメタファイルを `preview-stats.json` に書く（既定は出力フォルダ）                                                                                                                                                                     |
| `--loglevel <level>`         | すべて             | `trace`、`debug`、`info`（既定）、`warn`、`error`、`silent`。設定の `logLevel` でも可                                                                                                                                                                           |
| `--quiet`                    | すべて             | 警告とエラーだけ（`--loglevel warn`）。`dev` のアドレスは表示される                                                                                                                                                                                             |
| `--debug`                    | すべて             | 出力を増やす（`--loglevel debug`）                                                                                                                                                                                                                              |
| `--browser <path>`           | `test`             | 使う Chrome か Chromium（既定は `BUN_CHROME_PATH` か自動検出）                                                                                                                                                                                                  |
| `--maxWorkers <n>`           | `test`             | 同時にストーリーを実行するブラウザーのページ数。数か、`50%` のような CPU 数に対する割合で書く（既定は CPU 数 − 1。CPU が 2 つなら 2）                                                                                                                           |
| `--changed [ref]`            | `test`             | 変更に関わるストーリーだけを試す（[詳しくは](../writing-tests/in-ci.md#only-what-changed)）                                                                                                                                                                     |
| `--shard <part>/<parts>`     | `test`             | ストーリーの一部だけを試し、実行を複数のマシンに分ける（[詳しくは](../writing-tests/in-ci.md#several-machines)）                                                                                                                                                |
| `--visual`                   | `test`             | スクリーンショットを基準画像とも比べる                                                                                                                                                                                                                          |
| `-u, --update`               | `test`             | スクリーンショットを新しい基準画像として書く（`--visual` を含む）                                                                                                                                                                                               |
| `--snapshots <dir>`          | `test`             | 基準画像のフォルダ。指定したとおりに使う                                                                                                                                                                                                                        |
| `--report <dir>`             | `test`             | ビジュアルテストのレポートのフォルダ（既定 `catalog-visual-report`）                                                                                                                                                                                            |
| `--missing <mode>`           | `test`             | 基準画像がまだ無いとき: `write`、`fail`、`skip`（既定は CI で `fail`、それ以外で `write`）                                                                                                                                                                      |
| `--coverage`                 | `test`             | カバレッジレポートを書く（[テストカバレッジ](../writing-tests/test-coverage.md)）                                                                                                                                                                               |
| `--coverage-directory <dir>` | `test`             | カバレッジレポートのフォルダ（既定 `coverage/storybook`）                                                                                                                                                                                                       |
| `-h, --help`                 |                    | ヘルプを表示する                                                                                                                                                                                                                                                |
| `-v, --version`              |                    | バージョンを表示する                                                                                                                                                                                                                                            |

## 環境変数 {#environment-variables}

| 変数                  | 意味                                                                                                                                                                                                 |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BUN_CHROME_PATH`     | `test` が使う Chrome                                                                                                                                                                                 |
| `CI`                  | 設定されていると、`test --visual` は基準画像が無いときに失敗する                                                                                                                                     |
| `FIGMA_ACCESS_TOKEN`  | `figma pull` がフレームの取得に使う Figma のトークン（[デザイン](../addons/bundled/design.md#frames-saved-in-the-catalog)）                                                                          |
| `SOROE_BUN`           | 実行に使う Bun（npm・pnpm・Yarn で入れた場合）                                                                                                                                                       |
| `SOROE_CACHE_DIR`     | ダウンロードした Bun を置く場所（既定 `~/.cache/soroe`）                                                                                                                                             |
| `SOROE_COMPILE_CACHE` | `off` で、コンパイル済みの Vue / Svelte / MDX ファイルと、パッケージのコンポーネントの docgen を再利用しない。`on` で、CI でもその docgen を書き出す（[CI の速度](../writing-tests/in-ci.md#speed)） |
| `SOROE_DEBUG`         | `1` で、どの Bun を選んだかを表示する                                                                                                                                                                |
| `SOROE_GOOGLE_FONTS`  | `off` で、`next/font/google` が Google Fonts を取得しない（[Next.js](../get-started/frameworks/nextjs.md#fonts)）                                                                                    |

## 設定フォルダ {#a-config-folder}

既定では、設定はプロジェクトのルートの `soroe.config.*` から、プレビューとマネージャーのファイルは `.soroe/` から読みます。
`--config-dir` を使うと、3 つとも 1 つのフォルダから読みます。1 つのプロジェクトに複数のカタログがあるときに使います。

```text
.catalogs/
  marketing/   soroe.config.ts  preview.ts
  product/     soroe.config.ts  preview.ts  manager.ts
```

```sh
bunx soroe dev --config-dir .catalogs/product
```

フォルダはプロジェクトのルート（`--cwd`）からの相対パスで指定します。複数のカタログを同時に動かせます。
**Storybook との違い**: 設定の中のパス（`stories`、`staticDirs` など）は、設定フォルダではなく
プロジェクトのルートからの相対パスです。`testAllStories` と `soroeTest` には `configDir` としてフォルダを渡します。

## プレビューだけ {#preview-only}

`--preview-only` はカタログの UI を省きます。`dev` は `iframe.html` だけを配信し、`iframe.html?navigator=true` では
キャンバスの横にストーリーの簡単な一覧が出ます。`--open` を付けると、この一覧のあるページが開きます。`build` は、`index.html` とそのアセット
以外をすべて書き出します。[ストーリーの埋め込み](../sharing/embed.md)とテストにはこれで足ります。

## ビルドできるかを確かめる {#check-the-build}

_0.0.3 より後に追加（[新着情報](../whats-new.md)）。_

```sh
bunx soroe build --check
```

`--check` は `soroe build` と同じビルドを実行し、成功すればコード 0、失敗すればエラーを表示してコード 1 で終了します。
出力は書かず、前のビルドの出力フォルダも変更しません。CI では変更のたびに `--check` を実行し、ファイルが必要なところでだけ
通常のビルドを実行してください（[CI の例](../writing-tests/in-ci.md#check-the-build)）。

次のように、ビルドが失敗する問題があれば、`--check` も失敗します。

- 設定のエラー
- インデックスを作れないストーリーファイル、同じ id のストーリー
- 解決できないインポート、モジュールがエクスポートしていない名前のインポート
- ストーリー、コンポーネント、スタイルシート、MDX ページ、マネージャーアドオンの構文エラー

次のものは見つかりません。

- 描画すると例外を投げるストーリー、play 関数の失敗、アクセシビリティの問題（`soroe test` で見つかります）
- 型エラー（`tsc` を実行してください）
- ディスクの空き不足など、書き込むときにだけ起きる問題

`soroe test` もこの確認をするので、テストを実行する CI のジョブでは `--check` は要りません。

`--check` が省くのは出力だけで、ビルドの手順は 1 つも省かないので、かかる時間は通常のビルドとほぼ同じです。ビルドのほかのフラグも
一緒に使えます。`--stats-json` にはフォルダの指定が必要です。

## Storybook との違い {#differs-from-storybook}

Soroe では `-h` は `--host` ではなくヘルプです。`--no-open` は、Storybook 11 と同じく、受け付けて無視します。Storybook の
インストールを更新・修復するコマンド（`upgrade`、`migrate`、`automigrate`、`doctor`、`add`、`remove`、`info`）に
対応するものはありません。

<!-- translated from: 5f3e2f5ba5b2 -->
