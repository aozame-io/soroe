# 标签

标签（tags）是附加在故事和文档页上的标记。有些标签是内置的，决定条目出现在哪里；你也可以添加自己的标签，用来对故事进行分组、筛选或隐藏。

## 添加标签 {#applying-tags}

标签可以写在预览文件、meta 和故事中。它们从外到内逐层累加，带有 `!` 前缀的标签会移除从外层继承的标签：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  // Every story in this file: a docs page, and the custom "stable" tag
  tags: ['autodocs', 'stable'],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// Still built, but left out of tests
export const Experimental: Story = { tags: ['!test', 'experimental'] };

// Only for tests: not listed in the sidebar
export const ManyButtons: Story = { tags: ['!dev'] };
```

## 内置标签 {#built-in-tags}

| 标签       | 添加方式           | 效果                                                                     |
| ---------- | ------------------ | ------------------------------------------------------------------------ |
| `dev`      | 默认添加到所有条目 | 列在目录的侧边栏中。用 `!dev` 移除即可隐藏                               |
| `test`     | 默认添加到所有条目 | 由 `soroe test`、Vitest 和 bun test 运行。用 `!test` 移除                |
| `manifest` | 默认添加到所有条目 | 写入供 AI 代理使用的[清单](../ai/manifests.md)。用 `!manifest` 移除      |
| `autodocs` | 由你添加           | 为组件生成文档页（[Autodocs](../writing-docs/autodocs.md)）              |
| `play-fn`  | 自动添加           | 故事带有 play 函数                                                       |
| `test-fn`  | 自动添加           | 条目是用 `.test()` 编写的测试（[CSF Factories](./csf-factories.md)）     |
| `!visual`  | 由你添加           | 在视觉测试中跳过该故事（[视觉测试](../writing-tests/visual-testing.md)） |

要为每个故事生成文档页，请在预览文件中添加 `autodocs`：

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = { tags: ['autodocs'] };

export default preview;
```

## 按标签筛选 {#filtering-by-tag}

![在搜索框旁打开的标签筛选器：内置筛选项和项目的标签，各自带有数量和“排除”按钮](../../images/zh/tag-filter.webp)

侧边栏搜索框旁边的按钮会列出所有标签。点击某个标签只显示带有它的条目，也可以排除该标签来隐藏这些条目。内置筛选项“Documentation”“Play”和
“Testing”分别选取文档页、带有 play 函数的故事和测试。所选内容会写入 URL（`tags=stable;!experimental`）。

## 配置标签 {#configuring-tags}

`soroe.config.ts` 的 `tags` 选项设置每个标签的行为：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  tags: {
    // Hidden by the sidebar filter until someone includes it
    experimental: { defaultFilterSelection: 'exclude' },
    // Never in the sidebar or on docs pages, and not offered in the filter
    internal: { hideFromSidebar: true, hideFromAutodocs: true, hideFromFilterPanel: true },
  },
});
```

| 选项                     | 效果                                                     |
| ------------------------ | -------------------------------------------------------- |
| `defaultFilterSelection` | `'include'` 或 `'exclude'`：URL 中没有选择时筛选项的状态 |
| `hideFromSidebar`        | 不列出带有该标签的条目，用筛选也无法重新显示             |
| `hideFromAutodocs`       | 带有该标签的故事不会出现在生成的文档页中                 |
| `hideFromFilterPanel`    | 筛选菜单中不提供该标签                                   |

测试也可以按标签筛选：`@soroe/soroe/vitest` 和 `@soroe/soroe/bun-test` 接受 `tags: { include, exclude, skip }`（参见
[Vitest 和 bun test](../writing-tests/integrations/vitest.md)）。

<!-- translated from: a86b1df2e5ca -->
