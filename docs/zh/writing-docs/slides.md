# 幻灯片（Slides）

_已在当前源代码中，尚未发布到 npm。_

slides 插件把 MDX 页面一张一张地显示为幻灯片。幻灯片上的组件是真正的故事：演讲时可以操作，组件改了，幻灯片也会跟着变。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-mdx', '@soroe/addon-slides'],
});
```

## 编写幻灯片 {#write-a-deck}

把 [MDX 页面](./mdx.md)命名为 `*.slides.mdx`。分隔线（`---`）之后是下一张幻灯片。下面的例子展示按钮的故事：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Order now' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };
export const Disabled: Story = { args: { disabled: true } };
```

```mdx file=src/Talk.slides.mdx
import { Canvas, Meta } from '@soroe/soroe/blocks';

import * as ButtonStories from './components/Button.stories';

<Meta title="Talks/Our buttons" />

# Our buttons

What changed this quarter.

---

## One way to start an action

- A short label that starts with a verb
- One primary button on a screen

---

## Try it

<Canvas of={ButtonStories.Primary} />
```

MDX 页面里能写的内容都可以放到幻灯片上：[文档块](./doc-blocks.md)、你自己的组件、代码块、图片。第一张是标题页，文字更大。

幻灯片按 1280 × 720 像素的窗口排版，再缩放到实际可用的空间，因此无论在笔记本电脑还是投影仪上，文字和组件的比例都不变。
一张放不下的内容会被裁掉，请另起一张。

要让内容并排显示，用带有 `data-slide-columns` 的元素把它们包起来：

```mdx nocheck
<div data-slide-columns>
  <Canvas of={ButtonStories.Primary} />
  <Canvas of={ButtonStories.Disabled} />
</div>
```

## 演讲 {#give-the-talk}

| 按键                                                                | 作用               |
| ------------------------------------------------------------------- | ------------------ |
| <kbd>→</kbd> <kbd>↓</kbd> <kbd>Page Down</kbd> <kbd>Space</kbd>     | 下一张幻灯片       |
| <kbd>←</kbd> <kbd>↑</kbd> <kbd>Page Up</kbd> <kbd>Shift+Space</kbd> | 上一张幻灯片       |
| <kbd>Home</kbd> <kbd>End</kbd>                                      | 第一张和最后一张   |
| <kbd>F</kbd>                                                        | 全屏显示，以及退出 |

幻灯片下方的工具条里有作用相同的按钮。当焦点在组件的控件上时（按过它的按钮，或在它的输入框里输入之后），按键归组件所有。
点击幻灯片的空白处，按键就回到幻灯片。

故事会跟随工具栏的设置，例如主题和语言，所以同一份幻灯片可以用深色模式或其他语言展示。

## 以页面形式阅读 {#read-it-as-a-page}

工具条里的**以页面形式阅读**把幻灯片变成普通的文档页面，所有幻灯片上下排列；**以幻灯片形式查看**再变回来。
一个文件既是演讲稿，也是讲义。

## 分享 {#share-it}

幻灯片是目录中的一个页面。在[已发布的目录](../sharing/publish.md)里，它和其他页面一样有自己的地址。

- 要链接到某一张幻灯片，用工具栏的**在新标签页中打开画布**单独打开幻灯片，再复制地址：地址以幻灯片的编号结尾，例如 `#3`。
- 要生成 PDF，用浏览器打印该标签页。每张幻灯片各占一页。
- 要作为文档分发，先在该标签页中选择**以页面形式阅读**，然后打印。幻灯片会打印在普通纸张上，不带目录，组件和代码块也不会被截成两半。

该标签页只显示页面本身，没有外面的目录界面。任何文档页面都可以这样打开，因此用 MDX 写的页面可以作为一份独立的文档展示或发送。

**尚未支持**：演讲者备注和演讲者视图、幻灯片内的分步显示（逐项显示列表）、切换效果，以及幻灯片的主题。打印时，幻灯片的内容从纸张顶部开始，而不是居中。

<!-- translated from: aa3abe581db6 -->
