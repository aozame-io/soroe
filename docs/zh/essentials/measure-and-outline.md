# Measure 与 Outline

工具栏中有两个工具可以帮助检查间距和布局：

- **Measure**（快捷键 `M`）：将鼠标悬停在画布中的元素上，会显示其尺寸，并用颜色标出外边距、边框和内边距。对应 globals 中的 `measureEnabled`。
- **Outline**：在每个元素周围绘制边框，以便查看它们如何嵌套和对齐。对应 globals 中的 `outline`。

如果还要查看字体、颜色、对比度和 CSS 变量，请添加 [DevTools 插件](../addons/bundled/devtools.md)。

两者都可以用 globals 在故事中固定，或在启动时设置：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;

export const Outlined: StoryObj<typeof meta> = { globals: { outline: true } };
```

用 `features: { measure: false, outline: false }` 关闭它们。

<!-- translated from: 8e4854642613 -->
