# 视口（Viewport）

viewport 工具以设备尺寸，或以你拖动、输入的任意尺寸显示故事，以便检查响应式布局。设置的格式与 Storybook 相同。

![以 390 像素宽度显示的项目页面，上方是尺寸以及旋转和设备边框按钮](../../images/zh/viewport.webp)

<video src="../../images/zh/viewport.mp4" controls muted loop playsinline preload="metadata" aria-label="在视口菜单中选择 Phone、打开设备边框并旋转的视频"></video>

按下工具栏中的手机图标可以打开菜单。选择了尺寸时图标会高亮，鼠标悬停时会显示名称和尺寸。

默认菜单提供小屏手机（320×568）、大屏手机（414×896）、平板（834×1112）和桌面（1280×1024），下面还有[真实设备](#device-lists)。用 `parameters.viewport.options` 可以替换该列表：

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

选项还可以带有 `group`，即它在菜单中所属的标题；以及 `device`，即[浏览器自报的设备](#what-the-browser-says-it-is)。

所选内容是 globals 中的 `viewport`，即 `{ value: '<id>', isRotated: boolean }`。自定义尺寸写作 `'<宽>-<高>'`，例如 `'390-700'`。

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

## 适应画布 {#fit-into-the-canvas}

_0.1.0-beta.2 之后新增（[更新内容](../whats-new.md)）。_

比画布大的尺寸会缩小显示，无需滚动即可看到全部。能放下的尺寸以 100% 显示，不会放大。故事的尺寸仍是您选择的尺寸，因此断点和媒体查询的结果不变。

工具栏的缩放按钮从该比例继续调整，旁边的百分比就是当前的缩放比例。大于 100% 时放大按钮会着色，小于 100% 时缩小按钮会着色。调整窗口或面板大小时，您自己设置的缩放比例会保留。点击百分比或选择其他尺寸，即可重新适应画布。

文字太小难以阅读时，请放大，或者关闭面板、将面板移到右侧以腾出空间。

## 浏览器自报的设备 {#what-the-browser-says-it-is}

_0.1.0-beta.2 之后新增（[更新内容](../whats-new.md)）。_

选择真实设备时，浏览器也会自称是该设备。有些组件不看窗口宽度，而是在手机和电脑上显示不同的内容，这样就可以检查它们。要检查电脑上的窄窗口，请使用[自定义尺寸](#any-size)，此时浏览器仍如实报告自己。

| 故事读取的内容                                                     | iPhone、iPad 或 Android 设备                                    | Mac 或 Windows 电脑          |
| ------------------------------------------------------------------ | --------------------------------------------------------------- | ---------------------------- |
| `navigator.userAgent`、`appVersion`、`platform`、`vendor`          | iPhone 和 iPad 为 Safari，Android 为 Chrome                     | Chrome                       |
| `navigator.userAgentData`                                          | Android 上与 Chrome 相同；iPhone 和 iPad 上与 Safari 一样不存在 | 与 Chrome 相同               |
| `navigator.maxTouchPoints`                                         | 5                                                               | 0                            |
| `matchMedia()` 中的 `pointer`、`hover`、`any-pointer`、`any-hover` | 手指：匹配 `(pointer: coarse)` 和 `(hover: none)`               | 鼠标：匹配 `(pointer: fine)` |

iPad 与真机一样自称是 Mac，只能通过 `maxTouchPoints` 区分。Surface 自称是带触摸屏的 Windows 电脑。

在目录中选择另一类设备时，预览会重新加载，因此只在导入时读取一次 `navigator` 的代码也能得到正确的值。更改过的 args 会保留，在故事中操作的结果则不会。在 `soroe test` 和单独打开的故事页面中不会重新加载，只会重新绘制故事，这类代码会保留最初的值。

小屏手机、大屏手机、平板、桌面、自定义尺寸和文档页面不会改变这些内容。您自己的选项也一样，除非带有 `device`：`'iphone'`、`'ipad'`、`'android'`、`'android-tablet'`、`'mac'`、`'windows'` 或 `'windows-tablet'`。

```tsx file=.soroe/preview.tsx project=device-names
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    viewport: {
      options: {
        till: {
          name: 'Till',
          styles: { width: '1024px', height: '768px' },
          type: 'tablet',
          device: 'android-tablet',
        },
      },
    },
  },
};

export default preview;
```

页面无法改变浏览器的一切。以下内容仍与您的浏览器一致：

- 样式表中的 `@media (pointer: coarse)` 和 `@media (hover: none)`。即使 `matchMedia()` 给出不同的结果，样式仍取决于您实际使用的鼠标或手指；
- 请求的 `User-Agent` 标头，因此服务器据此做出的判断也不变；
- 触摸事件：点击仍是鼠标点击，也不会添加 `ontouchstart`；
- `devicePixelRatio`、`screen` 以及 worker 中的 `navigator.userAgent`；
- 引擎。在 Chrome 中选择 iPhone，绘制和行为仍是 Chrome 的。

要检查这些内容，请使用浏览器 DevTools 的设备模式或真机。

## 任意尺寸 {#any-size}

_0.0.3 之后新增（[更新内容](../whats-new.md)）。_

从菜单中选择设备后，其尺寸固定不变，只能旋转。要尝试其他尺寸，请选择**自定义尺寸**，它从之前所选的设备或当前画布的大小开始。然后用以下任一方式更改尺寸：

- **拖动**预览的右边缘、下边缘或角。
- **输入**画布上方的宽度和高度。↑ 和 ↓ 每次改变 1，按住 Shift 时每次改变 10。
- **使用键盘**：聚焦边缘后按方向键，每次改变 10，按住 Shift 时每次改变 50。

画布上方的栏中还有：

- 旋转按钮，用于交换宽度和高度，选择设备时也可使用；
- 宽高比。选择**保持当前比例**或 16:9 等比例后，更改一边时另一边会随之变化；
- 恢复为最初所选设备的按钮。

每边可为 40 到 9999 像素。尺寸包含在 URL 中，因此重新加载或分享链接后仍会保留，锁定的比例则不会保留。如果故事自己设置了视口，尺寸会被锁定。

## 设备边框 {#device-frame}

_0.0.3 之后新增（[更新内容](../whats-new.md)）。_

![同一页面显示在手机边框内，边框按钮旁有角度菜单](../../images/zh/device-frame.webp)

点击画布上方的**设备边框**按钮，故事周围会画出一个设备：手机、平板、笔记本电脑或显示器，取决于当前视口。旋转视口时，手机和平板的边框也会一起旋转。

- 故事的视口尺寸不变，因此断点和媒体查询的结果与没有边框时相同。[适应画布](#fit-into-the-canvas)时，边框也包含在内。
- 摄像头位于屏幕上方单独的一条区域内，不会遮住故事。该区域使用故事的背景色。
- 边框是简单的示意图，并非产品的准确外观。

浏览器会记住是否显示边框。它不包含在 URL 中，也不会出现在[并排对比](../sharing/compare.md)和视觉测试的截图里。

## 角度 {#angle}

_0.0.3 之后新增（[更新内容](../whats-new.md)）。_

显示边框时，可以从其他角度查看设备：

- **拖动来转动设备**：按下按钮后拖动设备。方向键每次转动 5 度，按住 Shift 时每次 15 度。双击或按 Home 键恢复正面。按钮开启期间，拖动和点击不会传给故事。
- **角度**：选择从左侧、从上方等方向查看。在该角度下仍可操作故事。

每个方向最多转动 75 度。重新加载页面后角度恢复为正面，它也不包含在 URL 中。要再次拖动自定义尺寸的边缘，请先恢复正面。

这里展示的是屏幕在透视下的形状，不会模拟真实屏幕在斜视时颜色和亮度的变化。

## 设备列表 {#device-lists}

![视口菜单：Phone、Tablet 和 Desktop，下面是带尺寸的 iPhone 列表](../../images/zh/viewport-menu.webp)

`@soroe/soroe/viewport` 导出以下列表：

- `DEVICE_VIEWPORTS`：默认菜单中的真实设备，从 iPhone 18 Pro、Pixel 11 到 iPad、折叠屏、MacBook 和显示器。_0.0.3 之后新增。_
- `MINIMAL_VIEWPORTS`：默认菜单顶部的四种尺寸，与 Storybook 相同。
- `INITIAL_VIEWPORTS`：Storybook 在 `storybook/viewport` 中提供的手机和平板，例如 `iphone14`、`ipad11p`。

尺寸是默认显示缩放下整个屏幕的 CSS 像素。在真实设备上，浏览器自身的栏会占用其中一部分。

```tsx file=.soroe/preview.tsx project=devices
import type { Preview } from '@soroe/soroe';
import { INITIAL_VIEWPORTS } from '@soroe/soroe/viewport';

const preview: Preview = {
  parameters: { viewport: { options: INITIAL_VIEWPORTS } },
  initialGlobals: { viewport: { value: 'ipad11p', isRotated: false } },
};

export default preview;
```

<!-- translated from: 0c1310f31878 -->
