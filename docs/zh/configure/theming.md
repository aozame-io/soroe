# 界面主题

目录界面跟随操作系统的浅色或深色设置，除非用户在[设置页面](./features-and-behavior.md#theme)中另行选择。要配合自己的品牌，或指定初始的配色，请在 `.soroe/manager.ts` 中为其设置主题：

```ts file=.soroe/manager.ts
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Sample UI',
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

如果 `brandImage` 宽高大致相等，且项目没有自己的图标，它也会成为浏览器标签页的图标。
使用横向的标志时，请同时[设置标签页的图标](./images-and-assets.md#the-browser-tabs-icon)。

`@soroe/soroe/theming` 的 `themes.light` 和 `themes.dark` 是两个完整的基础主题，`themes.normal` 则跟随操作系统（默认）。

`appBg` 是侧边栏的背景，`appContentBg` 是插件面板、设置页面、卡片和菜单的背景，`appPreviewBg` 是故事的背景。
如果浅色主题既没有改 `appBg` 也没有改 `appContentBg`，插件面板和设置页面也会使用侧边栏的灰色，故事的背景则是更浅的灰色。
如果改了其中之一而没有写 `appPreviewBg`，故事的背景是白色。用户可以在设置的[主题](./features-and-behavior.md#theme)页面把内置的灰色换成白色；主题中设置的颜色保持不变。

## 尺寸 {#sizes}

主题还可以设置目录界面的尺寸，单位是像素。没有写的项保持默认值：

```ts file=.soroe/manager.ts project=sizes
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    fontSize: 18,
    spacing: 5,
    controlHeight: 40,
    smallBorderRadius: 8,
    pillBorderRadius: 8,
  }),
});
```

| 变量                | 默认值 | 用途                                                                       |
| ------------------- | ------ | -------------------------------------------------------------------------- |
| `fontSize`          | 16     | 普通文字。较小和较大的文字按与它的比例变化                                 |
| `spacing`           | 4      | 间距的步长，所有间隙和内边距都是它的倍数                                   |
| `controlHeight`     | 32     | 按钮和输入框的高度。不设置时随 `fontSize` 变化：文字每大 1 像素，高 2 像素 |
| `smallBorderRadius` | 4      | 小部件的圆角：菜单的行、标签、代码                                         |
| `pillBorderRadius`  | 999    | 胶囊形部件、开关和徽章的圆角。设为 `0` 则变成方角                          |

在手机和平板上，按钮和输入框仍然高出 4 像素，与没有主题时一样。这些尺寸只用于目录界面：文档页面和你的故事保持各自的尺寸。

**与 Storybook 的区别**：Storybook 的主题没有尺寸变量。这五个是 Soroe 自己的。

## 图标 {#icons}

主题可以选择目录界面图标的样式：侧边栏、工具栏、面板和插件工具的图标都会改变。

```ts file=.soroe/manager.ts project=icons
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    base: 'light',
    iconStyle: 'solid',
    iconCorners: 'sharp',
  }),
});
```

| 变量          | 默认值    | 用途                                                     |
| ------------- | --------- | -------------------------------------------------------- |
| `iconStyle`   | `'line'`  | `'solid'` 会填充图标。`'duotone'` 会在线条后面淡淡地填色 |
| `iconCorners` | `'round'` | `'sharp'` 让线条的末端变方、拐角变尖                     |
| `iconStroke`  | 1.3       | 线条粗细，以图标的 16×16 网格计。实心图标会再粗 0.3      |

三个变量可以组合使用。样式与 [`@najimu/icons`](https://aozame-io.github.io/najimu/zh/icons#styles) 相同，这个包让你在自己的应用中使用目录界面的图标。和尺寸一样，文档页面和你的故事不受影响。

**与 Storybook 的区别**：Storybook 的主题没有图标变量。这三个是 Soroe 自己的。

## 字体 {#fonts}

目录界面自带用于拉丁字母的 Geist 和 Geist Mono，名称为 `"Soroe Sans"` 和 `"Soroe Mono"`。中文、日文等文字使用系统字体。可以用 `fontBase` 和 `fontCode` 替换它们，主题中没有写到的字体不会被下载。故事不受影响，仍使用项目自己的样式。

要在每台电脑上显示相同的日文字体，请把它作为 Web 字体加入。[Fontsource](https://fontsource.org) 的包被拆分成许多小文件，浏览器只下载包含页面中文字的那些文件：

```sh
bun add -d @fontsource-variable/noto-sans-jp
```

把包复制到目录中，并在界面和画布中都引入它的样式表：

```ts file=soroe.config.ts project=fonts
import { defineConfig } from '@soroe/soroe';

const font = '<link rel="stylesheet" href="./fonts/noto-sans-jp/index.css" />';

export default defineConfig({
  staticDirs: [
    { from: './node_modules/@fontsource-variable/noto-sans-jp', to: '/fonts/noto-sans-jp' },
  ],
  managerHead: font,
  previewHead: font,
});
```

然后把字体名写在 Soroe 自带字体的后面，拉丁字母仍使用 Soroe 的字体：

```ts file=.soroe/manager.ts project=fonts
import { addons } from '@soroe/soroe/manager';
import { create, themes } from '@soroe/soroe/theming';

addons.setConfig({
  theme: create({
    ...themes.normal,
    fontBase: '"Soroe Sans", "Noto Sans JP Variable", sans-serif',
    fontCode: '"Soroe Mono", "Noto Sans JP Variable", monospace',
  }),
});
```

`previewHead` 也会在画布中加载同一字体，因此组件也可以使用它。像在应用中一样，在组件自己的 CSS 里写上字体名即可。如果 `.soroe/preview.ts` 导入的 CSS 已经加载了应用的字体，不需要 `previewHead`，故事中也会显示：

```css
body {
  font-family: 'Noto Sans JP Variable', sans-serif;
}
```

文件会原样复制，因此几乎不增加构建时间。目录会增大，增量为包的大小（Noto Sans JP 约 7 MB）。中文字体的做法相同，例如 `@fontsource-variable/noto-sans-sc`。文档页请在下文的 `parameters.docs.theme` 中设置相同的 `fontBase` 和 `fontCode`。

## 文档页 {#docs-pages}

文档页面与目录界面一样，为浅色或深色。与 Storybook 一样，目录的单个 `theme` 不会改变文档页面的颜色；传入[浅色和深色两套主题](#a-light-and-a-dark-theme)时则会。故事背后的方框保持浅色，因为没有深色模式的组件会在深色背景上显示黑色文字；为组件选择名为 `dark` 的[主题](../essentials/themes.md)时，方框也会变为深色。如果要让页面使用自己的主题，不受目录界面影响，请设置 `parameters.docs.theme`。要让页面使用目录的单个主题的颜色，也是把同一个主题传给它：

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';
import { themes } from '@soroe/soroe/theming';

const preview: Preview = { parameters: { docs: { theme: themes.dark } } };

export default preview;
```

**与 Storybook 的区别**：在 Storybook 中，设置主题之前文档页面始终为浅色。

如果要切换的是组件而不是目录的主题，参见[主题](../essentials/themes.md)。

## 浅色和深色两套主题 {#a-light-and-a-dark-theme}

一个主题只有一个 `base`，所以目录一开始按这种配色显示。用户在设置页面选了另一种配色时，主题的品牌、字体、圆角和尺寸会保留，
颜色则换成那种配色的基础主题。要为两种配色都指定颜色，请为每种配色各传一个主题：

```ts file=.soroe/manager.ts project=pair
import { addons } from '@soroe/soroe/manager';
import { create } from '@soroe/soroe/theming';

addons.setConfig({
  theme: {
    light: create({ base: 'light', brandTitle: 'Sample UI', colorSecondary: '#3d4fd6' }),
    dark: create({ base: 'dark', brandTitle: 'Sample UI', colorSecondary: '#9aa5ff' }),
  },
});
```

目录会显示用户所选配色的那一个，没有选择时按操作系统的设置，文档页面也随之使用它的颜色、圆角和字体。使用[深色模式插件](../addons/bundled/dark-mode.md)时，
工具栏上的按钮切换文档页面的主题，设置页面切换界面的主题。也可以把两套主题作为 `parameters.darkMode.light` 和 `parameters.darkMode.dark` 交给该插件，但它们随画布一起加载，因此首次打开目录时会短暂显示内置主题。两处都设置时，使用 `.soroe/manager.ts` 中的主题。

**与 Storybook 的区别**：在 Storybook 中，`theme` 只能是一个主题。

## 示例 {#examples}

[十个目录](../examples.md#themes-for-the-catalog-ui)用各自的主题展示同样的故事：全部变量、徽标、网站图标、网络字体、尺寸、文档页面，
以及浅色和深色的一对主题。源代码在 [`examples/themes`](../../../examples/themes)。

<!-- translated from: 55b6baaa660d -->
