# 界面主题

目录界面跟随操作系统的浅色或深色设置，除非用户在[设置页面](./features-and-behavior.md#theme)中另行选择。要配合自己的品牌，或指定初始的配色，请在 `.soroe/manager.ts` 中为其设置主题：

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Acme UI',
    brandUrl: 'https://example.com',
    brandImage: '/logo.svg',
    brandTarget: '_self',
    colorSecondary: '#3d4fd6',
    appBorderRadius: 8,
    fontBase: '"Inter", system-ui, sans-serif',
  }),
});
```

`create()` 以 `base` 主题（`'light'` 或 `'dark'`，必填）为基础，应用你传入的变量。变量名与 Storybook 相同：

| 变量                                                                                       | 用途                             |
| ------------------------------------------------------------------------------------------ | -------------------------------- |
| `colorPrimary`、`colorSecondary`                                                           | 强调色：选中项、启用的工具、焦点 |
| `appBg`、`appContentBg`、`appPreviewBg`、`appHoverBg`、`appBorderColor`、`appBorderRadius` | 应用界面的各个表面               |
| `fontBase`、`fontCode`                                                                     | 字体                             |
| `textColor`、`textInverseColor`、`textMutedColor`                                          | 文本                             |
| `barBg`、`barTextColor`、`barHoverColor`、`barSelectedColor`                               | 工具栏和标签页                   |
| `buttonBg`、`buttonBorder`、`booleanBg`、`booleanSelectedBg`                               | 按钮和开关                       |
| `inputBg`、`inputBorder`、`inputTextColor`、`inputBorderRadius`                            | 表单字段                         |
| `brandTitle`、`brandUrl`、`brandImage`、`brandTarget`                                      | 侧边栏顶部的标题或徽标           |

`@soroe/soroe/theming` 的 `themes.light` 和 `themes.dark` 是两个完整的基础主题，`themes.normal` 则跟随操作系统（默认）。

## 文档页 {#docs-pages}

文档页默认为浅色。用 `parameters.docs.theme` 为其设置主题：

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';
import { themes } from '@soroe/soroe/theming';

const preview: Preview = { parameters: { docs: { theme: themes.dark } } };

export default preview;
```

如果要切换的是组件而不是目录的主题，参见[主题](../essentials/themes.md)。

<!-- translated from: 1b99602df507 -->
