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

## 逐项显示列表 {#show-a-list-one-item-at-a-time}

用带有 `data-slide-steps` 的元素把列表包起来，列表项就会一项一项地出现：

```mdx nocheck
<div data-slide-steps>

- A short label that starts with a verb
- One primary button on a screen

</div>
```

按**下一张幻灯片**显示下一项，最后一项之后进入下一张幻灯片。按**上一张幻灯片**时，先隐藏最后一项。返回到的幻灯片，以及用 <kbd>Home</kbd> 或
<kbd>End</kbd> 跳到的幻灯片，会显示整个列表。元素里没有列表时，它的直接子元素一个一个地出现。以页面形式阅读和打印时，全部显示。

## 演讲者备注 {#speaker-notes}

带有 `data-slide-notes` 的元素用来写这张幻灯片上要讲的话。它既不出现在幻灯片上，也不出现在页面上：

```mdx nocheck
# Our buttons

<aside data-slide-notes>

Greet the room. Say who the talk is for.

</aside>
```

按 <kbd>N</kbd> 或工具条上的备注按钮，打开演讲者窗口。窗口里显示当前幻灯片的备注、下一张的标题，以及窗口打开后经过的时间，
并且跟随幻灯片变化。在窗口里也可以用方向键和两个按钮翻页。把窗口放在自己的屏幕上，把幻灯片放到投影仪上。

备注是发送给浏览器的页面的一部分。在已发布的目录里，打开演讲者窗口或查看页面源代码的人都能读到备注。

## 主题 {#themes}

主题决定幻灯片的外观：颜色，以及字体、文字大小、四周的留白和文字的位置。没有指定主题的幻灯片使用目录的颜色。

`light`、`dark` 和 `accent`（用强调色填满幻灯片）这三个主题跟随目录自己的颜色。另外还有十三个各具外观的主题：

| 主题        | 外观                                   |
| ----------- | -------------------------------------- |
| `ink`       | 米色纸张、衬线字体、留白宽             |
| `chalk`     | 深绿色黑板、圆体字，全部居中           |
| `blueprint` | 深蓝底、等宽大写字母，带细边框         |
| `sunrise`   | 暖色渐变、粗白字，居中                 |
| `poster`    | 白底黑字，标题很大很紧，从顶部开始     |
| `terminal`  | 黑底绿色等宽字，偏小而紧凑             |
| `forest`    | 深绿底、米色衬线标题，侧边有色条       |
| `candy`     | 浅粉底、圆体紫字，正文偏大并居中       |
| `midnight`  | 渐深的藏青、细而亮的标题               |
| `kraft`     | 牛皮纸色、棕色衬线字，文字放在底部     |
| `signal`    | 黄底黑色大写字母，带边框               |
| `slate`     | 灰蓝底、偏小而沉稳的文字，一条蓝色色条 |
| `contrast`  | 黑底白字和黄字，正文偏大               |

这十三个主题里，每种文字颜色与其背景的对比度都不低于 4.5:1。它们都不带字体文件：每个主题按名称指定设备上已有的字体（包括日文和中文字体），
所以衬线体或圆体在不同设备上看起来可能略有不同。没有用到这十三个主题的幻灯片不会加载它们。

在预览的参数里为所有幻灯片指定主题：

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: { slides: { theme: 'dark' } },
};
export default preview;
```

要让某一张幻灯片使用自己的主题，在这张幻灯片里放一个带有 `data-slide-theme` 的元素：

```mdx nocheck
---

<span data-slide-theme="accent" />

## Thank you
```

自定义主题是写在预览所加载的样式表里、以主题名归在一起的一组 CSS 变量。幻灯片读取
`--slide-background`、`--slide-color`、`--slide-muted`、`--slide-accent`、`--slide-heading-color`、`--slide-font`、
`--slide-heading-font`、`--slide-heading-weight`、`--slide-heading-scale`、`--slide-heading-case`、
`--slide-heading-tracking`、`--slide-text-scale`、`--slide-leading`、`--slide-padding`、`--slide-justify`、
`--slide-items`、`--slide-align`、`--slide-frame` 和 `--slide-bar`：

```css
[data-slide-theme='paper'] {
  --slide-background: #fbf7ef;
  --slide-color: #2b2118;
  --slide-muted: #6b5d4f;
  --slide-font: Georgia, serif;
}
```

幻灯片上的故事保持自己的颜色：主题改变的是故事周围的幻灯片。

## 版式 {#layouts}

版式说明一张幻灯片的用途，并把标题、段落和列表放到合适的位置。在幻灯片里的某个元素上用 `data-slide-layout` 指定：

```mdx nocheck
---

<span data-slide-layout="number" />

## Components shared by both apps

87%

Up from 61% a year ago
```

| 版式        | 用途                                                            |
| ----------- | --------------------------------------------------------------- |
| `cover`     | 第一张：大标题放在底部，下面的段落较淡                          |
| `section`   | 一章的开始：章名单独居中，下面一条短线                          |
| `center`    | 全部居中                                                        |
| `statement` | 占满幻灯片的一句话。段落就是这句话，标题变成上方的小标签        |
| `number`    | 一个数字。标题说明它统计什么，第一个段落就是数字                |
| `quote`     | 大字显示引用（blockquote），下面的段落说明是谁的话              |
| `image`     | 图片铺满幻灯片，标题或段落叠在下边缘                            |
| `compare`   | `data-slide-columns` 元素的两个子元素变成两张卡片，第二张带标记 |
| `code`      | 小标题和较大的代码块，从顶部排起                                |
| `figure`    | 小标题，其余空间留给一个故事或图表                              |
| `summary`   | 标题在左，要点在右                                              |
| `agenda`    | 与 `summary` 相同，用于编号列表：要点前有大号数字               |

版式和主题可以写在同一个元素上（`<span data-slide-layout="cover" data-slide-theme="ink" />`），每种版式都可以配合每个主题使用。

## 演讲 {#give-the-talk}

| 按键                                                                | 作用               |
| ------------------------------------------------------------------- | ------------------ |
| <kbd>→</kbd> <kbd>↓</kbd> <kbd>Page Down</kbd> <kbd>Space</kbd>     | 下一张幻灯片       |
| <kbd>←</kbd> <kbd>↑</kbd> <kbd>Page Up</kbd> <kbd>Shift+Space</kbd> | 上一张幻灯片       |
| <kbd>Home</kbd> <kbd>End</kbd>                                      | 第一张和最后一张   |
| <kbd>F</kbd>                                                        | 全屏显示，以及退出 |
| <kbd>N</kbd>                                                        | 演讲者备注         |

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

**尚未支持**：打印时的版式和单张幻灯片的主题（打印出的每张纸都使用整套幻灯片的主题，没有版式）、幻灯片之间的切换效果，以及显示下一张幻灯片画面的演讲者视图（演讲者窗口显示的是下一张的标题）。打印时，幻灯片的内容从纸张顶部开始，而不是居中；只为某一张指定了主题的幻灯片按目录的颜色打印。

<!-- translated from: 7d639fe89891 -->
