# MCP サーバー

_0.0.2 より後に追加（[新着情報](../whats-new.md)）。_

開発サーバーは、Storybook 11 の `@storybook/addon-mcp` と同じく、`/mcp` で MCP（Model Context Protocol）のリクエストに
応えます。接続したエージェントはコマンドを実行せずにドキュメントのツールを使えます。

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

## プロトコル {#protocol}

エンドポイントは MCP の Streamable HTTP トランスポートで動きます。JSON-RPC のリクエストを `POST` で受け、JSON で応えます
（サーバー送信イベントとセッションはありません）。ツールにはテストを実行したりファイルを書いたりするものがあるため、別の Web サイトの
ページからのリクエストは拒否します。

**未対応**: 静的ビルドと `soroe preview` での `/mcp`（代わりに、ビルドの[マニフェスト](./manifests.md)を `@storybook/mcp` に
渡してください）と、ログインが必要な合成カタログへのサインイン。ログインが必要なカタログについては、ツールはそのカタログ自身の MCP サーバーの
アドレスを返します。

<!-- translated from: 8ee559914cae -->
