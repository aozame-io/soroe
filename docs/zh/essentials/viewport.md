# 视口（Viewport）

viewport 工具把画布调整为设备尺寸，以便检查响应式布局。设置的格式与 Storybook 9 相同。

默认菜单提供小屏手机（320×568）、大屏手机（414×896）、平板（834×1112）和桌面（1280×1024）。用 `parameters.viewport.options` 可以替换该列表：

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    viewport: {
      options: {
        phone: { name: 'Phone', styles: { width: '390px', height: '844px' }, type: 'mobile' },
        kindle: { name: 'Kindle', styles: { width: '600px', height: '963px' }, type: 'tablet' },
      },
    },
  },
};

export default preview;
```

所选内容是 globals 中的 `viewport`，即 `{ value: '<id>', isRotated: boolean }`。旋转按钮会交换宽度和高度。

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const OnPhone: Story = { globals: { viewport: { value: 'mobile1', isRotated: false } } };
export const Landscape: Story = { globals: { viewport: { value: 'mobile2', isRotated: true } } };
```

`parameters.viewport.disable` 对部分故事移除该工具。

**尚未支持**：Storybook 导出的设备列表（`INITIAL_VIEWPORTS`、`MINIMAL_VIEWPORTS`）；请自行编写所需的选项。

<!-- translated from: ce0dd59e46e9 -->
