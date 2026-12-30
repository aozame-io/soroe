# DevTools

devtools 插件把浏览器 DevTools 的一些功能带入目录：指针所指元素的样式、当场修改 CSS 和 HTML、深色模式和减少动态效果等媒体特性、放大文字、浏览器缩放、放慢动画，以及控制台。
从未打开过 DevTools 的人也能使用，而且设置会随链接一起分享。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/devtools'] });
```

**与 Storybook 的区别**：Storybook 没有这样的插件。

## 检查元素（Inspect） {#inspect}

![正在检查项目卡片：指针下的元素被标出，方框中列出其尺寸、字体、颜色和 CSS 变量，右侧面板中有 HTML 和已生效的 CSS 表格](../../../images/zh/inspect.webp)

按下工具栏中的**检查**按钮（快捷键 `I`），再将鼠标悬停在元素上。除了尺寸以及外边距、边框和内边距，还会显示：

- 字体、文字颜色和背景颜色；
- 文字与背景的对比度，以及达到的 WCAG 级别（未达到时为 `✕ AA`）。如果背景不是纯色（例如图片或渐变），则不显示；
- 与该元素匹配的规则所使用的 CSS 变量及其值，包括被其他规则覆盖的规则。

与此同时会打开**元素**面板，显示故事的 HTML 和该元素的 CSS。面板会出现在你上次选择的位置，即故事下方或右侧。关闭检查后，会回到之前打开的标签页。

- 点击元素后，面板会固定显示该元素；在此之前，面板跟随指针。面板中的**检查**按钮可以开启或关闭跟随，而不会关闭面板。选取期间的点击不会传到故事
- **悬停说明**决定何时显示列出字体和颜色的方框：立即显示、0.5 至 2 秒后显示，或不显示。外边距、边框和内边距始终显示
- 点击一行 HTML 也会选中对应的元素
- 使用键盘时，用 <kbd>Tab</kbd> 移到元素上，再按 <kbd>Enter</kbd>

右侧的按钮用于选择面板显示的内容，可以任意组合。空间足够时并排显示，否则上下排列，在手机上每次显示一个。也可以用**排列方式**按钮指定左右排列（面板较窄时也可以）或上下排列。拖动两部分之间的边界可以调整大小。浏览器会保存你的选择。

- **HTML**：故事中的元素
- **生效的 CSS**：对该元素生效的声明，以表格列出属性和值
- **全部 CSS**：匹配的所有规则，优先级最高的排在最前面。被覆盖的声明带有删除线

从外层元素继承的样式排在最后，背景颜色不同，标题会注明继承自哪个元素。

对应 globals 中的 `inspect`。检查与[测量（Measure）](../../essentials/measure-and-outline.md)不会同时启用：打开其中一个，
另一个就会关闭。

### 当场修改样式和 HTML {#change-styles-and-html}

![有两处更改的元素面板：卡片的 HTML、改过两个值的样式表格，以及编辑中的标志](../../../images/zh/elements.webp)

0.1.0-beta.2 之后新增。

在**元素**面板中点击一个值并输入新的值，故事会立即随之变化。

- <kbd>↑</kbd> 和 <kbd>↓</kbd> 使光标处的数字增减 1，按住 <kbd>Shift</kbd> 时为 10，按住 <kbd>Alt</kbd> 时为 0.1
- 表格或规则末尾的 **+** 用于添加属性。在表格中添加的属性只作用于该元素。输入时会提示属性名、属性值以及项目中的 CSS 变量。按 <kbd>Enter</kbd> 可以接着写下一个属性，也可以一次粘贴多行 CSS
- 点击 HTML 中的文字、属性名或属性值即可直接输入。按 <kbd>Tab</kbd> 移到下一处，按 <kbd>Esc</kbd> 恢复原来的内容。所选行中的 **+** 用于添加属性，例如 `title="Hello"`。清空属性名会删除该属性。使用键盘时，移到某一行后按 <kbd>F2</kbd> 开始输入；在所选行上也可以按 <kbd>Enter</kbd>
- 点击铅笔按钮，或双击标签，可以把该元素的全部 HTML 作为一段文本编辑。只要所有标签都已闭合，输入的内容会立即生效。按住 <kbd>Ctrl</kbd> 或 <kbd>⌘</kbd> 再按 <kbd>Enter</kbd> 结束编辑，即使还有未闭合的标签也会应用

在[控件](../../essentials/controls.md)中更改的设置也会反映到 HTML 中，并与其他更改一样计数。

有更改时，工具栏会显示查看更改的按钮。点击它可以查看更改前后的内容、撤销单处更改，或把全部更改复制为文本。**清除**会撤销所有更改，控件也会恢复原来的值。

对规则的更改会作用于它匹配的所有元素，其他故事中的元素也一样。对 `element.style` 和 HTML 的更改只属于当前故事，回到该故事时会再次应用。
**不会向你的文件写入任何内容**，重新加载页面后，更改就会消失。

如果组件在你改过 HTML 的位置绘制了其他内容，该更改就不再应用。面板不会列出伪元素的规则和来自其他源的样式表的规则；`@container` 规则无论条件是否满足都会列出。

## 呈现环境（Rendering） {#rendering}

![呈现环境菜单：减少动态效果、提高对比度、打印样式、配色方案、动画速度、浏览器缩放和文字大小](../../../images/zh/rendering.webp)

**呈现环境**菜单在其他条件下显示故事：

| 选项         | `globals.rendering`                  | 改变的内容                                          |
| ------------ | ------------------------------------ | --------------------------------------------------- |
| 配色方案     | `colorScheme: 'light'` 或 `'dark'`   | `prefers-color-scheme` 和 `light-dark()`            |
| 减少动态效果 | `reducedMotion: 'reduce'`            | `prefers-reduced-motion`                            |
| 提高对比度   | `contrast: 'more'`                   | `prefers-contrast`                                  |
| 打印样式     | `media: 'print'`                     | `@media print` 和 `@media screen`                   |
| 动画速度     | `animationSpeed: 0.1`（`0` 为停止）  | CSS 动画、过渡、`el.animate()`                      |
| 浏览器缩放   | `browserZoom: 1.25`                  | 页面宽度，以及页面上所有内容的大小                  |
| 文字大小     | `textScale: 1.25` 或 `textZoom: 1.3` | 文字的大小（见[下文](#text-size-and-browser-zoom)） |

所选内容保存在 URL 中，因此打开复制的链接会以同样的方式显示故事。故事也可以固定这些设置：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Dark: Story = { globals: { rendering: { colorScheme: 'dark' } } };
export const Calm: Story = { globals: { rendering: { reducedMotion: 'reduce' } } };
```

它也适用于 `soroe test`，并可作为[视觉测试模式](../../writing-tests/visual-testing.md)的 globals。

### 文字大小与浏览器缩放 {#text-size-and-browser-zoom}

需要更大文字的人会在不同的地方进行设置，页面对每种设置的反应也不同。菜单提供浏览器和设备实际具有的档位：

| 设置                                                            | globals       | 变大的内容                                                      |
| --------------------------------------------------------------- | ------------- | --------------------------------------------------------------- |
| Chrome、Edge、Firefox 或 Safari 的缩放                          | `browserZoom` | 所有内容。以 CSS 像素计算的页面宽度会变窄，因此媒体查询也会切换 |
| Android 的系统文字大小（Chrome）                                | `browserZoom` | 同上：Chrome 会把该设置转换为缩放                               |
| Chrome 或 Edge 的字号（9 至 24px）                              | `textScale`   | 用 `rem`、`em`、`%` 或 `medium` 等关键字指定的大小。`px` 不变   |
| iPhone 和 iPad 的文字大小                                       | `textScale`   | 同上，但仅限根元素使用 `font: -apple-system-body` 的页面        |
| Android 的系统文字大小（Firefox，以及应用内显示网页的 WebView） | `textZoom`    | 所有文字，包括 `px`                                             |

工具栏的缩放按钮只是放大预览以便查看，而 `browserZoom` 会保持在[视口](../../essentials/viewport.md)中所选设备的大小：
宽 402px 的手机在 200% 时，页面宽度为 201px。

在[列出所有组件的页面](../../get-started/browse-stories.md)上，这两项设置会应用于每个单元格。

要检查内容是否被截断，请把这些大小添加为[模式](../../writing-tests/visual-testing.md)。WCAG 2.2 要求文字放大到 200% 时仍可使用，
并要求 1280px 宽的窗口在 400% 缩放时无需横向滚动：

```tsx file=src/components/Button.stories.tsx project=sizes
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: {
    visual: {
      modes: {
        default: {},
        'large text': { rendering: { textZoom: 2 } },
        'browser zoom': { viewport: '1280x1024', rendering: { browserZoom: 4 } },
      },
    },
  },
} satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
```

在视觉测试中，`browserZoom` 会按缩放后的状态布局页面，但截图不会放大。

插件不会检查页面的设置：在没有使用 `-apple-system-body` 的页面上，iPhone 的文字大小同样会生效，而真实的 iPhone 不会有任何变化。

### 工作原理与限制 {#how-it-works-and-its-limits}

页面无法像 DevTools 那样改变浏览器报告的值，因此插件改变的是页面：改写样式表中的媒体查询和字号，自行响应 `matchMedia()`，并设置正在运行的动画的速度。
所以不涵盖以下内容：

- 来自其他源的样式表，浏览器不允许页面读取它们；
- 故事渲染后由库通过 `insertRule()` 添加的规则，直到故事再次渲染；
- 在预览文件顶层调用的 `matchMedia()`，它在插件启动之前运行；
- 根元素以外的元素上的 `color-scheme: light dark`；
- 由 JavaScript 定时器或 `requestAnimationFrame` 驱动的动画；
- 文档页，其中所有故事共用一个页面；
- 在 canvas 上绘制的文字，以及用属性指定大小的 SVG 文字；
- `env(preferred-text-scale)`、`window.devicePixelRatio` 和 `resolution` 媒体查询。

使用 `textZoom` 时，用 `em` 或 `rem` 指定的间距也会随文字变大，而真实的浏览器可能不会改变它们。

放慢 CPU 或网络需要使用 DevTools 本身。要模拟缓慢的响应，请在
[MSW 处理程序](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md)中使用 `delay()`。

## 控制台（Console） {#console}

![控制台面板，显示故事输出的一条 info 消息和一条警告](../../../images/zh/console.webp)

**控制台**面板列出当前故事用 `console.log()`、`info()`、`warn()`、`error()` 和 `debug()` 写入的内容，以及未被捕获的错误。它保留最近的 200 条
消息，并在每个故事开始时清空。消息仍会输出到浏览器的控制台，但来源会显示为该插件。

## 为某个故事关闭 {#turning-it-off-for-a-story}

`parameters: { devtools: { disable: true } }` 隐藏这两个工具和面板。

<!-- translated from: 8116667a79e0 -->
