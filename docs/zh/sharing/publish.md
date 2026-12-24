# 发布

```sh
bunx soroe build             # writes catalog-static/
bunx soroe build -o public/ui
bunx soroe preview           # serve the output locally to check it
```

输出可以在任何静态托管服务和任何子路径下运行：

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

- 故事按文件拆分，打开时才加载。无障碍检查器（axe-core，约 680 KB）是单独的文件，只在运行检查时加载。
- JavaScript 和 CSS 会经过压缩和 tree shaking。不会输出 source map。
- 相同的源代码总是生成相同的文件名，因此 `assets/` 可以永久缓存
  （`Cache-Control: public, max-age=31536000, immutable`）。`index.html`、`iframe.html`、`index.json`、`soroe-search.json`、`manifests/` 和
  `services/` 请以 `no-cache` 提供。`soroe preview` 使用的正是这些响应头。
- 传输压缩（gzip、brotli）由托管服务负责。

## 托管 {#hosting}

把文件夹上传到任何静态托管服务：GitHub Pages、Netlify、Cloudflare Pages、S3 等。以 GitHub Pages 为例：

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

## 链接到故事 {#linking-to-stories}

每个故事和文档页都有固定的 URL：`?path=/story/<id>` 和 `?path=/docs/<id>`。修改过的 args 和 globals 会保留在 URL 中
（`&args=…&globals=…`），侧边栏的标签筛选也是如此，因此你可以链接到与眼前完全一致的画面。工具栏的复制链接按钮（`⌥ ⇧ L`）可以
复制这个 URL。要在粘贴的地方显示标题和图片，请参阅[粘贴到其他地方的链接](./links.md)。

其他目录可以通过[组合](./composition.md)把你的目录加入它们的侧边栏：提供 `index.json` 就是为了这个用途。

AI 代理可以通过 MCP 读取已发布的目录：在它们的机器上运行 `soroe mcp <url>`，或使用 `soroe build --mcp cloudflare` 加到输出中的函数
（[MCP 服务器](../ai/mcp.md#a-built-catalog)）。

<!-- translated from: ccbe72e45bbf -->
