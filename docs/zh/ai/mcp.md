# MCP 服务器

_0.0.2 之后新增（[更新内容](../whats-new.md)）。_

开发服务器像 Storybook 11 的 `@storybook/addon-mcp` 一样，在 `/mcp` 响应 MCP（Model Context Protocol）请求。连接到它的代理无需运行命令就能使用文档工具。
[已构建或已发布的目录](#a-built-catalog)则提供其中一部分工具。

```sh
bunx soroe dev          # then point the agent at http://localhost:6006/mcp
```

以 Claude Code 为例：

```sh
claude mcp add --transport http soroe http://localhost:6006/mcp
```

## 工具 {#tools}

| 工具                        | 等同于                                  | 参数                                                                              |
| --------------------------- | --------------------------------------- | --------------------------------------------------------------------------------- |
| `stories-preview`           | `soroe tools stories preview`           | `stories`（数组，必填）                                                           |
| `stories-changed`           | `soroe tools stories changed`           | `since`（字符串）                                                                 |
| `stories-find-by-component` | `soroe tools stories find-by-component` | `componentPaths`（数组，必填）、`maxDistance`（整数）                             |
| `review-create`             | `soroe tools review create`             | `title`、`description`（字符串），`collections`、`changedFiles`（数组），均为必填 |
| `test-run`                  | `soroe tools test run`                  | `files`（数组）、`stories`（数组）、`changed`（布尔值或字符串）、`a11y`（布尔值） |
| `docs-list`                 | `soroe tools docs list`                 | `withStoryIds`（布尔值）                                                          |
| `docs-show`                 | `soroe tools docs show`                 | `id`（字符串，必填）；有 `refs` 时还有 `storybookId`                              |
| `docs-show-story`           | `soroe tools docs show-story`           | `storyId`，或 `componentId` 和 `storyName`；有 `refs` 时还有 `storybookId`        |
| `inspect-dom`               | `soroe tools inspect dom`（soroe 独有） | `storyId`（字符串，必填）、`args`、`globals`（对象）、`viewport`（字符串）        |
| `inspect-a11y-tree`         | `soroe tools inspect a11y-tree`         | 同上                                                                              |
| `inspect-screenshot`        | `soroe tools inspect screenshot`        | 同上，另有 `path`（字符串），用于同时保存 PNG                                     |

`inspect-screenshot` 除文本外，还以 MCP 图像内容的形式返回图片。它的 `path` 必须是项目内的 `.png` 文件。

`stories-preview` 和 `review-create` 的链接指向代理访问 `/mcp` 时所用的地址。

返回的文本与[代理工具](./tools.md)输出的相同，只是工具采用 MCP 的命名方式（`docs-show`，而不是 `bunx soroe tools docs show`）；对于同一个目录，文档工具的
回答与 `@storybook/mcp` 相同。它们读取目录的当前状态：保存文件后，下一次调用就能看到变化。`initialize` 返回的说明会告诉代理先列出组件，并且只使用有文档的
props。

在浏览器中打开该地址，可以查看工具列表和连接命令。

## 使用其他路径 {#another-path}

`/mcp` 始终启用。要更改路径，请列出 Storybook 的插件名称，并附上 `endpoint` 选项（无需安装该包）：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: [{ name: '@storybook/addon-mcp', options: { endpoint: '/tools/mcp' } }],
});
```

## 已构建的目录 {#a-built-catalog}

_0.1.0-alpha.4 之后新增（[更新内容](../whats-new.md)）。_

已经构建好的目录也可以回答代理，只需要它发布的文件（[清单](./manifests.md)、故事索引和搜索文本）。它不读取源代码，也不运行浏览器，因此不提供需要这些的工具
（`test-run`、`inspect-*`、`review-create`、`stories-changed`、`stories-find-by-component`）：

| 工具                                        | 回答                                                                                    |
| ------------------------------------------- | --------------------------------------------------------------------------------------- |
| `docs-list`、`docs-show`、`docs-show-story` | 与开发服务器的相同，内容是构建时的目录                                                  |
| `docs-search`（Soroe 独有）                 | `query`（字符串，必填）、`limit`（整数）：文本中包含所有词语的组件、props、故事和文档页 |
| `stories-preview`                           | `stories`（`{ storyId, props, globals }` 的数组）：指向已发布目录中各故事的链接         |

有三种使用方式。

**在代理所在的机器上**，适用于任何静态托管上的目录（GitHub Pages 等自己无法回答 `POST` 请求）。`soroe mcp` 是一个通过 stdio 通信的 MCP 服务器，它会获取目录的文件：

```sh
bunx soroe mcp https://ui.example.com/     # a published catalog, from its address alone
bunx soroe mcp catalog-static               # a build output on disk
claude mcp add catalog -- bunx soroe mcp https://ui.example.com/
```

它也能读取 Storybook 11 的构建结果，后者发布相同的清单（没有 `docs-search`）。传入文件夹时不提供 `stories-preview`，因为没有可以链接的地址。`soroe mcp` 只获取所给地址之下的文件，
并且不跟随重定向，因此请传入目录的最终地址。

**在 `soroe preview` 中**，通过 `/mcp` 访问，可以在本地试用托管后的回答。

**在 Cloudflare 上**，它作为远程服务器运行在已发布的文件旁边，代理所在的机器上不需要安装任何东西：

```sh
bunx soroe build --mcp cloudflare
```

这样构建时还会写入 `_worker.js`（回答 `/mcp` 并读取目录文件的函数，压缩后约 12 KB）、`_routes.json`（在 Cloudflare Pages 上，只有 `/mcp` 会运行该函数）和
`.assetsignore`。在 Cloudflare Pages 上，直接部署这个文件夹即可。对于带静态资源的 Worker，请在配置中指向该脚本：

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

之后代理连接到目录的地址：

```sh
claude mcp add --transport http catalog https://ui.example.com/mcp
```

该函数只读取工具所请求的条目（列表读取两个文件，一个组件约四个）。由于目录是公开的，而且这些工具只读取内容，它会回答来自任何网站的请求。`soroe preview` 与开发服务器
一样，会拒绝来自其他网站页面的请求。

## 协议 {#protocol}

该端点使用 MCP 的 Streamable HTTP 传输方式：以 `POST` 接收 JSON-RPC 请求，并以 JSON 响应（没有 server-sent events，也没有会话）。由于这些工具会运行测试并写入
文件，来自其他网站页面的请求会被拒绝。

**尚未支持**：面向 Cloudflare 以外托管服务的函数（请在那里把目录的地址传给 `soroe mcp`，或把[清单](./manifests.md)提供给 `@storybook/mcp`）、已构建目录所组合的
目录（`refs`），以及登录需要身份验证的组合目录。对于最后一种，工具会给出该目录自己的 MCP 服务器地址。

<!-- translated from: e02bd6e524a2 -->
