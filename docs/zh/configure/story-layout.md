# 故事布局与渲染

## 布局 {#layout}

`parameters.layout` 决定故事在画布中的位置：

| 值                 | 效果                                   |
| ------------------ | -------------------------------------- |
| `'padded'`（默认） | 故事周围有少量内边距                   |
| `'centered'`       | 水平和垂直居中                         |
| `'fullscreen'`     | 没有内边距，适用于页面、页头和全宽布局 |

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Button>;

export default meta;
export const Centered: StoryObj<typeof meta> = {};
```

## 画布页面 {#the-canvas-page}

每个故事都渲染到 `iframe.html` 中的 `<div id="storybook-root">`（为兼容现有的样式和测试而保留此 id）。与 Storybook 一样，布局是 `<body>` 上的类
（`sb-main-padded`、`sb-main-centered`、`sb-main-fullscreen`），因此项目自己针对 `#storybook-root` 的规则（内边距、flex）会叠加在其上。页面不设置字体：在你的
全局样式设置字体之前，故事使用浏览器默认字体。全局样式来自预览文件的导入和 `previewHead`（参见
[图片、字体和资源](./images-and-assets.md#adding-tags-to-the-canvas-head)）。

必须在任何故事渲染之前运行一次的代码（polyfill、全局模拟、注册自定义元素），可以写在预览文件的顶层；如果需要清理，则写在 `beforeAll` 中。

<!-- translated from: 899858eafdb4 -->
