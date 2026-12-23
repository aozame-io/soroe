# 颜色拾取器（Color picker）

_在 0.0.3 之后添加（[新内容](../whats-new.md)）。_

按下工具栏中的**拾取颜色**按钮（快捷键 `C`），然后点击屏幕上的任意位置，即可看到：

- 以 HEX、RGB 和 OKLCH 表示的颜色，均可复制；
- 在故事所在位置具有该颜色的项目 CSS 变量，可按 `var(--name)` 的形式复制。以 `--tw-` 和 `--soroe-` 开头的变量不会列出；
- 该颜色在白色、黑色以及上一次拾取的颜色上的对比度，以及达到的 WCAG 级别。检查文字时，请先拾取背景，再拾取文字颜色。

![点击徽章后的取色器：文字颜色的 HEX、RGB 和 OKLCH，CSS 变量 --good，以及在白色和黑色上的对比度](../../images/zh/color-picker.webp)

AA 要求 4.5:1；大号文字（24px，粗体为 18.66px）和控件的组成部分要求 3:1。AAA 要求 7:1。

## 浏览器 {#browsers}

Chrome、Edge 等 Chromium 浏览器自带取色器，可以读取任意像素，包括图片、渐变和阴影。需要通过 `https` 或 `localhost` 打开。

在 Firefox 和 Safari 中，或使用普通 `http` 地址时，改为在画布中指向元素。点击文字会拾取文字颜色，点击其他位置会拾取背景颜色。使用键盘时，按 Tab 移到元素上再按 Enter，按 Esc 取消。这种方式无法读取图片和渐变。

颜色以 sRGB 表示，因此广色域屏幕上更鲜艳的颜色会被收入该范围。

## 关闭 {#turning-it-off}

在 `soroe.config.ts` 中设置 `features: { colorPicker: false }` 即可移除该按钮。

**与 Storybook 的区别**：Storybook 没有用于画布的颜色拾取器。用于修改 arg 的 `color` 控件请参阅[控件](./controls.md)页面。要就地查看元素的样式，请使用 [DevTools 插件](../addons/bundled/devtools.md)的 Inspect。

<!-- translated from: 5f50ad751c44 -->
