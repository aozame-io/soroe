# MCP 服务器

_0.0.2 之后新增（[更新内容](../whats-new.md)）。_

开发服务器像 Storybook 11 的 `@storybook/addon-mcp` 一样，在 `/mcp` 响应 MCP（Model Context Protocol）请求。连接到它的代理无需运行命令就能使用文档工具。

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

## 协议 {#protocol}

该端点使用 MCP 的 Streamable HTTP 传输方式：以 `POST` 接收 JSON-RPC 请求，并以 JSON 响应（没有 server-sent events，也没有会话）。由于这些工具会运行测试并写入
文件，来自其他网站页面的请求会被拒绝。

**尚未支持**：静态构建或 `soroe preview` 中的 `/mcp`（请改为把构建结果中的[清单](./manifests.md)提供给 `@storybook/mcp`），以及登录需要身份验证的组合目录。
对于后者，工具会给出该目录自己的 MCP 服务器地址。

<!-- translated from: 8ee559914cae -->
