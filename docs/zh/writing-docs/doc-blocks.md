# 文档块

文档块（doc blocks）是构成文档页的组件。Autodocs 页面由它们组成，MDX 页面则从 `@soroe/soroe/blocks` 导入它们。带有 `of` 的块接受
故事模块（`of={ButtonStories}`）或单个故事（`of={ButtonStories.Primary}`）；没有 `of` 时，使用由 `<Meta of={…} />` 关联的故事。
MDX 页面需要 [MDX 插件](./mdx.md)：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx'],
});
```

| 块              | 渲染内容                                                                                                                                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<Meta>`        | 不渲染任何内容。`of` 将页面关联到故事文件；`title` 为独立页面命名                                                                                                                                                       |
| `<Title>`       | 组件名称，或其子元素                                                                                                                                                                                                    |
| `<Subtitle>`    | 子元素；没有时使用 `parameters.componentSubtitle` 或 `docs.subtitle`                                                                                                                                                    |
| `<Description>` | `docs.description.component`、meta 或组件的 JSDoc 注释；或 `of` 所指故事的说明                                                                                                                                          |
| `<Primary>`     | 关联文件中的第一个故事，带“显示代码”                                                                                                                                                                                    |
| `<Canvas>`      | 带“显示代码”的单个故事。`sourceState`：`"shown"` 展开，`"none"` 移除；`additionalActions` 添加按钮；`story` 接受 `<Story>` 的 props；`withToolbar` 添加缩放按钮、从头重新渲染故事的按钮，以及在新标签页中打开故事的链接 |
| `<Story>`       | 单个故事，只渲染。`inline={false}` 使用 iframe，`height` 设置高度（默认为 `docs.story`）                                                                                                                                |
| `<Stories>`     | 除第一个以外的所有故事，每个都有标题。`includePrimary` 包含第一个；`title` 更改标题                                                                                                                                     |
| `<ArgTypes>`    | 只读的 args 表。`include`、`exclude`、`sort` 默认取自 `parameters.docs.argTypes`                                                                                                                                        |
| `<Controls>`    | 带控件的 args 表：编辑后，页面上任何位置的该故事都会重新渲染。`include`、`exclude`、`sort` 默认取自 `parameters.docs.controls`                                                                                          |
| `<Source>`      | 故事的代码（与 `<Canvas>` 下方显示的相同）或你传入的 `code`，带高亮和复制按钮。`language`、`type`、`format`、`transform` 和 `dark` 优先于 `parameters.docs.source`                                                      |
| `<Heading>`     | `<h2>`，id 由其文本生成（`disableAnchor` 不生成 id）。`<Subheading>` 是 `<h3>`                                                                                                                                          |
| `<Anchor>`      | 子元素，放在故事链接（`#anchor--<story id>`）滚动到的元素中                                                                                                                                                             |
| `<Markdown>`    | Markdown 字符串（GitHub 风格），例如以文本形式导入的 README                                                                                                                                                             |
| `<Unstyled>`    | 不应用文档页排版样式的子元素；`<Wrapper>` 将子元素设为无衬线字体                                                                                                                                                        |

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The main action of a view. */
export const Primary: Story = { args: { primary: true } };
export const Small: Story = { args: { size: 'small' } };
```

```mdx file=src/components/Button.mdx
import {
  Canvas,
  Controls,
  Description,
  Meta,
  Source,
  Story,
  Subtitle,
  Title,
} from '@soroe/soroe/blocks';

import * as ButtonStories from './Button.stories';

<Meta of={ButtonStories} />

<Title />

<Subtitle>Start an action</Subtitle>

<Description of={ButtonStories.Primary} />

<Canvas of={ButtonStories.Primary} />

A small button, without its code:

<Story of={ButtonStories.Small} />

<Controls of={ButtonStories.Primary} />

Styles live in a separate file:

<Source language="css" code=".button { border-radius: 6px; }" />
```

用 Markdown 编写的标题也有 id（与 Storybook 中 `rehype-slug` 生成的相同）：转为小写，去掉标点，空格变为 `-`，同一标题在页面上重复时
加上 `-1`、`-2`……

## 样式指南 {#style-guides}

![用文档块制作的 Foundations 页面：调色板列出每种颜色的名称和值](../../images/zh/doc-blocks.webp)

`<ColorPalette>`、`<IconGallery>` 和 `<Typeset>` 用于记录设计令牌。它们不需要故事，因此只有 `<Meta title="…" />` 的页面也能使用。

| 块               | 渲染内容                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------- |
| `<ColorPalette>` | 由 `<ColorItem>` 行组成的表格                                                                                 |
| `<ColorItem>`    | `title`、`subtitle` 以及 `colors` 中每种颜色的色板：颜色列表，或“标签 → 颜色”的对象                           |
| `<IconGallery>`  | `<IconItem>` 网格：每一项显示其子元素（图标）和 `name`                                                        |
| `<Typeset>`      | 以 `fontSizes` 中的每种字号（数字表示像素）显示 `sampleText`（或默认例句），可指定 `fontFamily`、`fontWeight` |

```mdx file=src/StyleGuide.mdx
import {
  ColorItem,
  ColorPalette,
  IconGallery,
  IconItem,
  Markdown,
  Meta,
  Typeset,
} from '@soroe/soroe/blocks';

<Meta title="Design/Style guide" />

# Style guide

## Colors

<ColorPalette>
  <ColorItem title="Brand" subtitle="Buttons and links" colors={['#1ea7fd', '#0b6aa2']} />
  <ColorItem title="Gray" subtitle="Text" colors={{ text: '#333', muted: '#666' }} />
</ColorPalette>

## Type

<Typeset fontSizes={[12, 16, 24]} fontWeight={400} fontFamily="system-ui, sans-serif" />

## Icons

<IconGallery>
  <IconItem name="dot">
    <svg viewBox="0 0 10 10" aria-hidden="true">
      <circle cx="5" cy="5" r="4" />
    </svg>
  </IconItem>
</IconGallery>

<Markdown>
{`
  ## Changelog

- Added the brand colors
  `}
  </Markdown>
```

## 目录导航 {#table-of-contents}

`parameters.docs.toc` 在文档页旁边显示页内目录，对生成的页面和 MDX 页面都有效。可以设为 `true`，或设为对象：

| 键                 | 作用                                                |
| ------------------ | --------------------------------------------------- |
| `headingSelector`  | 要列出的标题（默认 `h3`：在生成的页面上即故事名称） |
| `ignoreSelector`   | 要排除的标题（默认 `.docs-story *, .skip-toc`）     |
| `contentsSelector` | 查找标题的范围（默认为整个页面）                    |
| `title`            | 列表上方的标题（不设置时，标题只提供给屏幕阅读器）  |
| `disable`          | 保留空列以维持布局，但不列出任何内容                |

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    docs: { toc: { headingSelector: 'h2, h3', title: 'On this page' } },
  },
};
export default preview;
```

故事内部的标题不会列出。屏幕宽度小于 768px 时隐藏该列。

## 用 React 编写自己的块 {#your-own-blocks-in-react}

文档页不依赖 React 构建，因此适用于所有框架。安装了 React 并加载了 [Storybook 兼容插件](../migration.md#6-run-both-side-by-side)的项目，
可以像在 Storybook 中一样用 React 编写自己的块：在 `.tsx` 文件中从 `@storybook/addon-docs/blocks` 导入块，并用 `useOf` 读取页面信息。

```tsx nocheck
import { Canvas, Description, useOf } from '@storybook/addon-docs/blocks';

export const Overview = () => {
  const { csfFile, preparedMeta } = useOf('meta', ['meta']);
  const first = Object.values(csfFile.stories).find((s) => s.tags.includes('overview'));
  return (
    <>
      <Description />
      {first && <Canvas of={first.moduleExport} sourceState="none" />}
      <p>{preparedMeta.parameters.fileName}</p>
    </>
  );
};
```

这样，页面上的 React 组件（在 MDX 或 `parameters.docs.page` 中）就由 React 渲染，以下参数的行为也与 Storybook 相同：

| 参数              | 作用                                                                     |
| ----------------- | ------------------------------------------------------------------------ |
| `docs.page`       | 替换组件的生成页面，通常使用 MDX 模板（`<Meta isTemplate />`）           |
| `docs.container`  | 包裹页面的 React 组件，接收 `context`（`channel`、`projectAnnotations`） |
| `docs.components` | MDX 元素（`h1`、`code`、`a` 等）对应的组件                               |

对于 `'meta'`、`'story'`、`'component'`、故事文件或其中的某个故事，`useOf` 返回 `{ type: 'meta', csfFile, preparedMeta }`、
`{ type: 'story', story }` 或 `{ type: 'component', component }`。`HeaderMdx`、`HeadersMdx`、`AnchorMdx`、`CodeOrSourceMdx` 和
`DocsContainer` 也从同一处导入。

## 尚未支持 {#not-yet-supported}

没有 `TableOfContents` 组件本身（请使用 `parameters.docs.toc`）。`unsafeTocbotOptions` 会被忽略。
没有兼容插件时，`useOf` 可以在 MDX 页面中使用，但 React 组件由项目的渲染器挂载。

<!-- translated from: ac726bf38e6a -->
