# RTL

RTL 插件在工具栏中添加一个按钮，用于在从左到右和从右到左之间切换故事。它的功能与社区插件 `storybook-addon-rtl` 相同，使用相同的 global；
在 `addons` 中写那个名称也会加载本插件。

![以阿拉伯语显示、从右到左排列的商店页面](../../../images/zh/rtl.webp)

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ addons: ['@soroe/soroe/addons/rtl'] });
```

该按钮设置 `addonRtl` global（`'ltr'` 或 `'rtl'`），它会成为渲染故事的元素的 `dir` 属性。要一开始就从右到左显示，请使用 `initialGlobals`：

```ts file=.soroe/preview.ts
import type { Preview } from '@soroe/soroe';

const preview: Preview = { initialGlobals: { addonRtl: 'rtl' } };

export default preview;
```

故事可以固定自己的方向，此时该故事上的按钮会被禁用：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'שמירה' } } satisfies Meta<typeof Button>;
export default meta;

export const RightToLeft: StoryObj<typeof meta> = { globals: { addonRtl: 'rtl' } };
```

使用 CSF Next 时，从 `@soroe/soroe/addons/rtl` 导入 `addonRtl`，并在 `definePreview` 中以 `addons: [addonRtl()]` 注册。

如果组件也会随语言变化，请改用 [i18n 插件](./i18n.md)：它的“区域设置”菜单会在 `<html>` 上设置 `lang` 和 `dir`。

<!-- translated from: 236d77cef376 -->
