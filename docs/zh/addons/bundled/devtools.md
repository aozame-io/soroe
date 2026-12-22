# DevTools

_0.1.0-alpha.1 之后新增（[更新内容](../../whats-new.md)）。_

devtools 插件把浏览器 DevTools 的一些功能带入目录：指针所指元素的样式、深色模式和减少动态效果等媒体特性、放慢动画，以及控制台。
从未打开过 DevTools 的人也能使用，而且设置会随链接一起分享。

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/devtools'] });
```

**与 Storybook 的区别**：Storybook 没有这样的插件。

## 检查元素（Inspect） {#inspect}

按下工具栏中的**检查**按钮（快捷键 `I`），再将鼠标悬停在元素上。除了尺寸以及外边距、边框和内边距，还会显示：

- 字体、文字颜色和背景颜色；
- 文字与背景的对比度，以及达到的 WCAG 级别（未达到时为 `✕ AA`）。如果背景不是纯色（例如图片或渐变），则不显示；
- 与该元素匹配的规则所使用的 CSS 变量及其值，包括被其他规则覆盖的规则。

对应 globals 中的 `inspect`。检查与[测量（Measure）](../../essentials/measure-and-outline.md)不会同时启用：打开其中一个，
另一个就会关闭。

## 呈现环境（Rendering） {#rendering}

**呈现环境**菜单在其他条件下显示故事：

| 选项         | `globals.rendering`                 | 改变的内容                               |
| ------------ | ----------------------------------- | ---------------------------------------- |
| 配色方案     | `colorScheme: 'light'` 或 `'dark'`  | `prefers-color-scheme` 和 `light-dark()` |
| 减少动态效果 | `reducedMotion: 'reduce'`           | `prefers-reduced-motion`                 |
| 提高对比度   | `contrast: 'more'`                  | `prefers-contrast`                       |
| 打印样式     | `media: 'print'`                    | `@media print` 和 `@media screen`        |
| 动画速度     | `animationSpeed: 0.1`（`0` 为停止） | CSS 动画、过渡、`el.animate()`           |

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

### 工作原理与限制 {#how-it-works-and-its-limits}

页面无法像 DevTools 那样改变浏览器报告的值，因此插件改变的是页面：改写样式表中的媒体查询，自行响应 `matchMedia()`，并设置正在运行的动画的速度。
所以不涵盖以下内容：

- 来自其他源的样式表，浏览器不允许页面读取它们；
- 故事渲染后由库通过 `insertRule()` 添加的规则，直到故事再次渲染；
- 在预览文件顶层调用的 `matchMedia()`，它在插件启动之前运行；
- 根元素以外的元素上的 `color-scheme: light dark`；
- 由 JavaScript 定时器或 `requestAnimationFrame` 驱动的动画；
- 文档页，其中所有故事共用一个页面。

放慢 CPU 或网络需要使用 DevTools 本身。要模拟缓慢的响应，请在
[MSW 处理程序](../../writing-stories/mocking-data-and-modules/mocking-network-requests.md)中使用 `delay()`。

## 控制台（Console） {#console}

**控制台**面板列出当前故事用 `console.log()`、`info()`、`warn()`、`error()` 和 `debug()` 写入的内容，以及未被捕获的错误。它保留最近的 200 条
消息，并在每个故事开始时清空。消息仍会输出到浏览器的控制台，但来源会显示为该插件。

## 为某个故事关闭 {#turning-it-off-for-a-story}

`parameters: { devtools: { disable: true } }` 隐藏这两个工具和面板。

<!-- translated from: 76662a6e6a28 -->
