# Markdown 页面

普通的 Markdown 文件也会成为文档页，无需安装编译器。它们由 Bun 内置的 Markdown 解析器渲染（GitHub 风格，并像 GitHub 一样过滤原始
HTML）。

![用普通 Markdown 文件编写的更新日志，作为目录中的页面显示，包含标题、列表和表格](../../images/zh/markdown.webp)

默认匹配两种路径：

- `src/**/*.docs.md`，通常放在组件旁边
- `docs/**/*.md`，用于指南

```text
src/components/Card.docs.md   → "components/Card", next to the Card stories
docs/getting-started.md       → "getting-started"
```

与故事一样，glob 中第一个通配符之前的文件夹（`src/`、`docs/`）不会出现在标题中。页面在侧边栏中的名称取自其第一个标题。

在 `soroe.config.ts` 中用 `docs` 更改 glob：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  docs: ['src/**/*.docs.md', 'src/**/*.mdx', 'guides/**/*.md'],
});
```

Markdown 页面不能渲染故事或组件，这种情况请使用 [MDX](./mdx.md)。

<!-- translated from: 02aeb7696a7f -->
