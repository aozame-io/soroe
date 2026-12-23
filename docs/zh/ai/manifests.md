# 清单

Soroe 会写出 Storybook 11 的**清单**（manifest）：描述组件及其 props 和用法的简短 JSON 文件。这样，AI 编程代理就能找到组件并使用正确的 props，而不必
grep 源代码或臆造 API。

| URL                          | 内容                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `/manifests/components.json` | 所有拥有故事的组件：名称、说明、摘要，以及指向其 props 和故事代码片段的链接         |
| `/manifests/docs.json`       | 所有未关联到组件的 MDX 或 Markdown 页面，带有摘要和源代码链接                       |
| `/manifests/components.html` | 供人阅读的两者内容，以及读取时遇到的问题（可用来确认代理会看到什么）                |
| `/services/…`                | 清单通过 `$ref` 链接的详细信息：每个组件的 docgen、故事的代码片段、每个页面的源代码 |

它们由 `soroe build` 写出（与 `index.json` 放在一起），也由 `soroe dev` 提供，格式与 Storybook 11.0 写出的相同（`"v": 1`）。

## 包含的内容 {#what-goes-in}

- **组件**：每个组件 id（故事 id 中 `--` 之前的部分）对应一个条目。props 来自与 [ArgTypes 块](../writing-docs/autodocs.md#docgen)相同的 docgen（JSX 组件为
  `reactDocgenTypescript`，Vue 为 TypeScript 形式的描述）。说明取自 meta 上方的 JSDoc，没有时取自组件的 JSDoc；组件的 `@summary` 和其他 JSDoc 标签会保留。meta 的
  [`subcomponents`](../writing-stories/stories-for-multiple-components.md#subcomponents) 也以同样的方式描述，放在该组件的条目中。
- **故事**：每个故事附有根据其 args 生成的代码片段，直接从源代码读取，不会运行代码：

  ```tsx nocheck
  const Primary = () => <Button label="Save" variant="primary" onClick={fn()} />;
  ```

  带有自己的 `render` 的故事显示该函数。Vue 故事会变为以 args 作为属性的单文件组件。无法静态读取的 args（导入的值、Vue 中的 `fn()`、对其他故事的 `args`
  以外内容的展开）会在该故事的 `warning` 中列出。

- **导入**：代码片段所用到的、故事文件中的导入。
- **文档页**：带有 `<Meta of={…} />` 的 MDX 页面列在其组件之下；其他 MDX 和 Markdown 页面写入 `docs.json`。

## 排除内容 {#leaving-things-out}

每个故事和文档页默认都带有 `manifest` 标签。要排除某一项，请移除该标签：

```ts file=src/components/Button.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { label: 'Save' } };
// not shown to agents
export const Internal: Story = { args: { label: 'Debug' }, tags: ['!manifest'] };
```

在 meta 上写 `tags: ['!manifest']` 可以排除整个文件，写 `<Meta tags={['!manifest']} />` 可以排除 MDX 页面。

要两者都不写出（[插件添加的清单](../addons/writing-presets.md#adding-manifests)仍会写出）：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  features: { componentsManifest: false },
});
```

## 供代理使用 {#using-them-from-an-agent}

Soroe 自己的[面向已构建目录的 MCP 服务器](./mcp.md#a-built-catalog)会读取这些文件：在代理所在的机器上运行 `soroe mcp <url>`，或在已发布的文件旁边放一个函数。

Storybook 的 MCP 库 `@storybook/mcp` 也可以原样读取这些文件：把它的 `manifestProvider` 指向 Soroe 的构建结果（或开发服务器），代理就能使用 `docs-list`、
`docs-show` 和 `docs-show-story` 工具。对于已发布的目录：

```ts nocheck
import { createStorybookMcpHandler } from '@storybook/mcp';

const handler = await createStorybookMcpHandler({
  manifestProvider: async (_request, path) =>
    (await fetch(new URL(path, 'https://ui.example.com/'))).text(),
});

Bun.serve({
  port: 6100,
  fetch: (request) =>
    new URL(request.url).pathname === '/mcp'
      ? handler(request)
      : new Response(null, { status: 404 }),
});
```

在命令行中，[`soroe tools`](./tools.md) 会根据这些文件输出同样的文档。

开发服务器自身也在 `/mcp` 提供 [MCP 端点](./mcp.md)，带有相同的工具。

Svelte 组件和自定义元素（`renderer: 'lit'`）以 TypeScript 接口和列表的形式描述，其故事与 Storybook 的写法一样，为 Svelte 文件和 `html` 模板。纯 HTML 目录的
组件会与其故事一起列出，但没有 props 和代码片段。

**尚未支持**：故事写在 `*.stories.svelte` 文件中的组件，列出时没有 props 和代码片段。

**与 Storybook 的区别**：props 由 Soroe 自己的 docgen 读取，采用 react-docgen-typescript 的格式（Storybook 11 使用 react-component-meta、vue-component-meta 等
运行 TypeScript 编译器的工具）。对于 Lit，`onSomething` 形式的 arg 显示为监听器（`@something=${…}`），这正是 Soroe 渲染的内容；Storybook 则显示为属性。代码片段
保留故事文件中 args 的原有写法，不重新格式化。不会写出 Storybook 的 `template`（用于实时代码片段）。

<!-- translated from: 4758048c1f9a -->
