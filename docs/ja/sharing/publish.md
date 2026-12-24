# 公開

```sh
bunx soroe build             # writes catalog-static/
bunx soroe build -o public/ui
bunx soroe preview           # serve the output locally to check it
```

出力はどの静的ホスティングでも、どのサブパスでも動きます。

```text
catalog-static/
├── index.html       the catalog UI
├── iframe.html      the preview (where stories render)
├── index.json       the story index (Storybook's v5 format)
├── soroe-search.json  the texts that the search looks in
├── manifests/       components and docs for AI agents (../ai/manifests.md)
├── services/        the details the manifests point to
└── assets/          every other file, with a content hash in its name
```

- ストーリーはファイルごとに分割され、開いたときに読み込まれます。アクセシビリティの検査（axe-core、約 680 KB）は別の
  ファイルで、検査を実行するときだけ読み込みます。
- JavaScript と CSS は圧縮し、使わないコードを取り除きます。ソースマップは書き出しません。
- 同じソースからは常に同じファイル名ができるので、`assets/` は無期限にキャッシュできます
  （`Cache-Control: public, max-age=31536000, immutable`）。`index.html`、`iframe.html`、`index.json`、
  `soroe-search.json`、`manifests/`、
  `services/` は `no-cache` で配信してください。`soroe preview` も、このとおりのヘッダーで配信します。
- 通信の圧縮（gzip、brotli）は行わないので、ホスティングの機能を使ってください。

## ホスティング {#hosting}

GitHub Pages、Netlify、Cloudflare Pages、S3 など、好きな静的ホスティングにフォルダをアップロードします。GitHub Pages では次のようにします。

```yaml
name: Publish catalog
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: github-pages
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.5.0 }
      - run: bun install --frozen-lockfile
      - run: bunx soroe build
      - uses: actions/upload-pages-artifact@v3
        with: { path: catalog-static }
      - uses: actions/deploy-pages@v4
```

## ストーリーにリンクする {#linking-to-stories}

どのストーリーとドキュメントページにも、変わらない URL（`?path=/story/<id>` と `?path=/docs/<id>`）があります。変更した args と
globals（`&args=…&globals=…`）も、サイドバーのタグの絞り込みも URL に残るので、見ているとおりの状態にリンクできます。
ツールバーのリンクをコピーするボタン（`⌥ ⇧ L`）で、その URL をコピーできます。
貼った先に題と画像を表示する方法は、[ほかの場所に貼ったリンク](./links.md)にあります。

[コンポジション](./composition.md)を使えば、ほかのカタログのサイドバーに自分のカタログを含められます。`index.json` は
そのために配信しています。

AI エージェントは、公開したカタログを MCP で読めます。エージェントのマシンで `soroe mcp <url>` を動かすか、`soroe build --mcp cloudflare` が
出力に加える関数を使います（[MCP サーバー](../ai/mcp.md#a-built-catalog)）。

<!-- translated from: ccbe72e45bbf -->
