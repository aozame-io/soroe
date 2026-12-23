# MCP サーバー

_0.0.2 より後に追加（[新着情報](../whats-new.md)）。_

開発サーバーは、Storybook 11 の `@storybook/addon-mcp` と同じく、`/mcp` で MCP（Model Context Protocol）のリクエストに
応えます。接続したエージェントはコマンドを実行せずにドキュメントのツールを使えます。
[ビルドや公開をしたカタログ](#a-built-catalog)はその一部のツールで応えます。

```sh
bunx soroe dev          # then point the agent at http://localhost:6006/mcp
```

たとえば Claude Code では、次のように登録します。

```sh
claude mcp add --transport http soroe http://localhost:6006/mcp
```

## ツール {#tools}

| ツール                      | 同じ働きのコマンド                      | 引数                                                                                |
| --------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------- |
| `stories-preview`           | `soroe tools stories preview`           | `stories`（配列、必須）                                                             |
| `stories-changed`           | `soroe tools stories changed`           | `since`（文字列）                                                                   |
| `stories-find-by-component` | `soroe tools stories find-by-component` | `componentPaths`（配列、必須）、`maxDistance`（整数）                               |
| `review-create`             | `soroe tools review create`             | `title`、`description`（文字列）、`collections`、`changedFiles`（配列）。すべて必須 |
| `test-run`                  | `soroe tools test run`                  | `files`（配列）、`stories`（配列）、`changed`（真偽値か文字列）、`a11y`（真偽値）   |
| `docs-list`                 | `soroe tools docs list`                 | `withStoryIds`（真偽値）                                                            |
| `docs-show`                 | `soroe tools docs show`                 | `id`（文字列、必須）。`refs` があれば `storybookId` も                              |
| `docs-show-story`           | `soroe tools docs show-story`           | `storyId`、または `componentId` と `storyName`。`refs` があれば `storybookId` も    |
| `inspect-dom`               | `soroe tools inspect dom`（soroe 独自） | `storyId`（文字列、必須）、`args`、`globals`（オブジェクト）、`viewport`（文字列）  |
| `inspect-a11y-tree`         | `soroe tools inspect a11y-tree`         | 同上                                                                                |
| `inspect-screenshot`        | `soroe tools inspect screenshot`        | 同上と、PNG の保存もする `path`（文字列）                                           |

`inspect-screenshot` は、テキストと一緒に画像を MCP の画像コンテンツとして返します。`path` に書けるのは、プロジェクトの中の
`.png` ファイルだけです。

`stories-preview` と `review-create` のリンクは、エージェントが `/mcp` に接続したアドレスを指します。

応答は[エージェント向けツール](./tools.md)の出力と同じテキストで、ツール名だけが MCP の書き方になります（`bunx soroe tools docs show`
ではなく `docs-show`）。ドキュメントのツールは、同じカタログに対する `@storybook/mcp` と同じ応答を返します。カタログは
呼び出した時点の状態を読むので、ファイルを保存すれば次の呼び出しに反映されます。`initialize` は、まずコンポーネントを一覧し、
ドキュメントにある props だけを使うようエージェントに伝える指示を返します。

ブラウザーでこのアドレスを開くと、ツールの一覧と接続のコマンドが見られます。

## 別のパスにする {#another-path}

`/mcp` は常に有効です。パスを変えるには、Storybook のアドオン名を `endpoint` オプション付きで書きます（パッケージを
入れる必要はありません）。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [{ name: '@storybook/addon-mcp', options: { endpoint: '/tools/mcp' } }],
});
```

## ビルドしたカタログ {#a-built-catalog}

_0.1.0-alpha.4 より後に追加（[新着情報](../whats-new.md)）_

ビルド済みのカタログも、公開するファイル（[マニフェスト](./manifests.md)、ストーリーのインデックス、検索用のテキスト）だけで
エージェントに応えられます。ソースを読まず、ブラウザーも動かさないので、それらが必要なツール（`test-run`、`inspect-*`、`review-create`、
`stories-changed`、`stories-find-by-component`）は出しません。

| ツール                                      | 応答                                                                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `docs-list`、`docs-show`、`docs-show-story` | 開発サーバーのものと同じ。内容はビルドした時点のカタログ                                                                  |
| `docs-search`（Soroe 独自）                 | `query`（文字列、必須）、`limit`（整数）。テキストにすべての語を含むコンポーネント、props、ストーリー、ドキュメントページ |
| `stories-preview`                           | `stories`（`{ storyId, props, globals }` の配列）。公開されているカタログのストーリーへのリンク                           |

使い方は 3 つあります。

**エージェントのマシンから使う**方法は、どの静的ホスティングのカタログにも使えます（GitHub Pages などは `POST` のリクエストに自分では
応えられません）。`soroe mcp` は、カタログのファイルを取得して応える、stdio の MCP サーバーです。

```sh
bunx soroe mcp https://ui.example.com/     # a published catalog, from its address alone
bunx soroe mcp catalog-static               # a build output on disk
claude mcp add catalog -- bunx soroe mcp https://ui.example.com/
```

同じマニフェストを公開している Storybook 11 のビルドも読めます（`docs-search` は使えません）。フォルダを渡したときは、リンク先の
アドレスが無いので `stories-preview` を出しません。`soroe mcp` が取得するのは、渡したアドレスの下にあるファイルだけです。
リダイレクトはたどらないので、カタログの最終的なアドレスを渡してください。

**`soroe preview`** は `/mcp` で応えます。ホスティングでの応答を手元で試せます。

**Cloudflare に置く**と、公開したファイルの隣で動くリモートのサーバーになり、エージェントのマシンには何も要りません。

```sh
bunx soroe build --mcp cloudflare
```

このビルドは `_worker.js`（`/mcp` に応えてカタログのファイルを読む関数。圧縮して約 12 KB）と、`_routes.json`（Cloudflare Pages で
`/mcp` だけが関数を動かすようにする）と、`.assetsignore` も書き出します。Cloudflare Pages にはこのフォルダをそのままデプロイします。
静的アセット付きの Worker では設定でこのスクリプトを指します。

```jsonc
{
  "name": "ui-catalog",
  "main": "catalog-static/_worker.js",
  "compatibility_date": "2026-01-01",
  "assets": {
    "directory": "catalog-static",
    "binding": "ASSETS",
    "run_worker_first": ["/mcp"],
  },
}
```

エージェントはカタログのアドレスに接続します。

```sh
claude mcp add --transport http catalog https://ui.example.com/mcp
```

関数が読むのは、ツールが求めた項目だけです（一覧で 2 ファイル、コンポーネント 1 つで 4 ファイルほど）。カタログは公開されていて、ツールは
読むだけなので、どの Web サイトからのリクエストにも応えます。`soroe preview` は開発サーバーと同じく、別の Web サイトのページからの
リクエストを拒否します。

## プロトコル {#protocol}

エンドポイントは MCP の Streamable HTTP トランスポートで動きます。JSON-RPC のリクエストを `POST` で受け、JSON で応えます
（サーバー送信イベントとセッションはありません）。ツールにはテストを実行したりファイルを書いたりするものがあるため、別の Web サイトの
ページからのリクエストは拒否します。

**未対応**: Cloudflare 以外のホスティング向けの関数（カタログのアドレスを `soroe mcp` に渡すか、[マニフェスト](./manifests.md)を
`@storybook/mcp` に渡してください）、ビルドしたカタログが合成しているカタログ（`refs`）、ログインが必要な合成カタログへのサインイン。
ログインが必要なカタログについては、ツールはそのカタログ自身の MCP サーバーのアドレスを返します。

<!-- translated from: e02bd6e524a2 -->
