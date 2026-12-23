# Measure 与 Outline

工具栏中有两个工具可以帮助检查间距和布局：

- **Measure**（快捷键 `M`）：将鼠标悬停在画布中的元素上，会显示其尺寸，并用颜色标出外边距、边框和内边距，还可以使用画布边缘的[标尺](#rulers)。对应 globals 中的 `measureEnabled`。
- **Outline**：在每个元素周围绘制边框，以便查看它们如何嵌套和对齐。对应 globals 中的 `outline`。

![在表格上测量：顶部和左侧显示标尺，标签显示指针下徽章的尺寸、margin 和 padding](../../images/zh/measure.webp)

![在同一表格上显示轮廓：每个元素都有细边框](../../images/zh/outline.webp)

如果还要查看字体、颜色、对比度和 CSS 变量，请添加 [DevTools 插件](../addons/bundled/devtools.md)。

## 标尺 {#rulers}

_在 0.0.3 之后添加（[新内容](../whats-new.md)）。_

开启 Measure 后，画布的上方和左侧会显示标尺。刻度是故事页面的像素，滚动或缩放后依然准确，并会标出指针位置和悬停元素的范围。

- **任意距离**：在画布上拖动。两端会吸附到下方元素的边缘，按住 Shift 可保持直线，按 Esc 清除。
- **两个元素的间距**：指向第一个元素，按住 Alt（Mac 上为 Option），再移到第二个元素。如果一个元素在另一个里面，则显示它到四边的距离。
- **参考线**：点击标尺可在该位置添加参考线，也可以从标尺中拖出。拖动可移动参考线，拖回标尺即可删除，角上的 × 会删除全部。切换故事时参考线会保留，重新加载页面后消失。

使用键盘时，按 Tab 可以移到标尺和参考线：在标尺上按 Enter 添加参考线，方向键每次移动 1 像素（按住 Shift 为 10 像素），Delete 删除。用 Tab 移到的元素也会显示尺寸。

拖动操作仍会传给故事，因此试用可拖动的组件时请关闭 Measure。在滑块、输入框和 `draggable` 元素上拖动不会开始测量。

**与 Storybook 的区别**：Storybook 的 Measure 只显示尺寸，没有标尺。

## 使用 globals {#with-globals}

两者都可以用 globals 在故事中固定，或在启动时设置：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;

export const Outlined: StoryObj<typeof meta> = { globals: { outline: true } };
```

用 `features: { measure: false, outline: false }` 关闭它们。

<!-- translated from: 678817185673 -->
