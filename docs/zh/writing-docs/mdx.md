# MDX

MDX 文件可以混合使用 Markdown 和组件。你可以用它手写组件页面，或编写介绍、使用规范等独立页面。与 Storybook 的 docs 插件一样，MDX 由
MDX 插件 `@soroe/addon-mdx` 提供：

```sh
bun add -d @soroe/addon-mdx
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx'],
});
```

没有这个插件时，`.mdx` 文件不会进入目录（并显示警告）。从 Storybook 复制来的 main.ts 中如果列出了 `@storybook/addon-docs`（及其选项），
并且安装了本插件，就会使用本插件。页面由用 Rust 编写的 MDX 编译器 `satteri` 编译；配置了 `remark-gfm` 以外的
[remark / rehype 插件](#remark-and-rehype-plugins)时则使用 `@mdx-js/mdx`。两者渲染出的页面相同，但 satteri 快得多（在 4 核、Bun 1.5.0
上测得）：

|                                 | `@mdx-js/mdx` 3.1.1      | `satteri` 0.11.7       |
| ------------------------------- | ------------------------ | ---------------------- |
| `build`，200 个 MDX 页面        | 1.54 秒                  | 0.22 秒                |
| `build`，2 个 MDX 页面          | 193 毫秒                 | 136 毫秒               |
| 启动开发服务器，200 个 MDX 页面 | 1.61 秒                  | 0.17 秒                |
| 安装（npm，无缓存）             | 2.9 秒，104 个包，9.9 MB | 1.0 秒，3 个包，5.0 MB |

默认匹配 `src/**/*.mdx` 和 `docs/**/*.{md,mdx}`，可以在 `soroe.config.ts` 中用 `docs` 更改。

## 组件页面 {#a-component-page}

![Button 的 MDX 页面：带徽章的标题、带“显示代码”链接的实时故事、文字和 props 表格](../../images/zh/mdx.webp)

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };
export const Secondary: Story = {};
export const Disabled: Story = { args: { disabled: true } };
```

```mdx file=src/components/Button.mdx
import { Canvas, Controls, Meta, Primary, Stories, Title } from '@soroe/soroe/blocks';

import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

<Title />

Buttons start an action. Keep the label short and start it with a verb.

<Primary />

## Disabled buttons

Explain nearby why a button is disabled.

<Canvas of={ButtonStories.Disabled} />

<Controls />

<Stories />
```

`<Meta of={ButtonStories} />` 将页面关联到故事文件：页面使用该组件的标题，并替换 Autodocs 生成的页面。之后的[文档块](./doc-blocks.md)
都引用这些故事。

## 独立页面 {#a-standalone-page}

改为给页面指定自己的标题：

```mdx file=src/Introduction.mdx
import { Meta } from '@soroe/soroe/blocks';

<Meta title="Introduction" />

# Sample UI

Components for Acme's products. Start with the **Components** section in the sidebar.
```

## 链接到其他页面 {#links-to-other-pages}

要链接到目录中的页面或故事，请写出地址中从 `?path=` 开始的部分：

```md
See the [Button page](?path=/docs/components-button--docs) or
[its disabled state](?path=/story/components-button--disabled).
```

这样的链接只会打开页面或故事，地址中的其他部分不起作用。如果地址中还有其他内容（例如 `&compare=slider`），或者指向的既不是页面也不是故事，请写成
`<a href="./?path=…" target="_top">`：浏览器会加载该地址。

## 使用自己的组件 {#using-your-own-components}

MDX 可以导入并渲染你的组件（React 或 hono/jsx）：

```mdx file=src/Colors.mdx
import { Meta } from '@soroe/soroe/blocks';

import { Button } from './components/Button';

<Meta title="Guides/Buttons in text" />

You can place a <Button label="real button" /> right in a paragraph.
```

写在组件标签之间的子内容是渲染成 DOM 的 Markdown，而不是你所用框架的元素，因此请通过 props 向组件传递内容。

## 多种语言的页面 {#pages-in-more-than-one-language}

_0.1.0-alpha.5 之后新增（[更新内容](../whats-new.md)）_

页面可以导入其他 MDX 页面。将译文页面导出为 `translations`，就会显示与全局变量 `locale` 对应的页面（没有时使用 [i18n 插件](../addons/bundled/i18n.md)的默认语言）。`ja` 也用于 `ja-JP`：

```mdx nocheck
import { Meta } from '@soroe/soroe/blocks';

import Ja from './ja/Introduction.mdx';
import Zh from './zh/Introduction.mdx';

export const translations = { ja: Ja, zh: Zh };

<Meta title="Introduction" />

# Sample UI
```

译文页面不需要 `<Meta>`。请将它们排除在 [`docs` 的 glob](../configure/index.md) 之外，例如写成 `docs: ['docs/*.mdx']`，否则它们会作为单独的页面出现在侧边栏中。

## remark 和 rehype 插件 {#remark-and-rehype-plugins}

与 Storybook 的 docs 插件一样，通过插件选项中的 `mdxPluginOptions` 传入。
如果只用 `remark-gfm`（表格、删除线、任务列表、脚注），只需安装它本身（`bun add -d remark-gfm`）：satteri 内置了相同的语法，
编译器仍然是 satteri。

```ts nocheck
import { defineConfig } from '@soroe/soroe';
import remarkGfm from 'remark-gfm';

export default defineConfig({
  addons: [
    {
      name: '@soroe/addon-mdx',
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
  ],
});
```

satteri 无法运行其他插件，也无法运行带选项的 `remark-gfm`。这时 MDX 由 `@mdx-js/mdx` 编译，请一并安装
（`bun add -d @mdx-js/mdx`）。

## 说明 {#notes}

- 在开发服务器上保存 MDX 文件时，只重新编译并渲染该页面。
- 写明语言的代码块（` ```tsx `）会像 `<Source>` 一样高亮，并带有复制按钮。
- MDX 页面适用于所有渲染器：页面本身由 Soroe 渲染，其中的故事使用你的渲染器。

<!-- translated from: e64201e69fad -->
