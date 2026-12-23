# 手机和平板

_0.0.5 之后新增（[更新内容](../whats-new.md)）_

组件不用改就能用手指操作。本页说明组件在手机上自己会做什么，以及你的页面需要做什么。

## 组件做什么 {#what-the-components-do}

- **更容易按**：在用手指操作的设备上（`pointer: coarse`），按钮、输入框和行的高度是 36px，而不是 28px。
  接了鼠标的平板保持较小的尺寸
- **输入框不会被放大**：手机上的 Safari 在文字小于 16px 的输入框获得焦点时会放大页面，并且不会还原。
  在触屏设备上，输入框的文字是 16px
- **窄窗口**：任何组件都不会超出 320px 宽的窗口。`AppLayout` 在 760px 以下把菜单收进 `Drawer`
- **设备的边缘**：`Drawer`、轻提示和 `AppLayout` 的横条会避开刘海和返回主屏幕的横条，
  见[下文](#the-edges-of-the-device)

## 自己决定高度 {#your-own-height}

[令牌](./theming.md#your-own-colors)的 `controlHeight` 在所有设备上都是同一个高度。只想改触屏设备的高度时，
在 CSS 里设置变量：

```css
@media (pointer: coarse) {
  :root {
    --soroe-control-s: 40px;
    --soroe-control-m: 44px;
    --soroe-control-l: 48px;
    --soroe-control-xl: 56px;
  }
}
```

## 设备的边缘 {#the-edges-of-the-device}

手机会用刘海、圆角和返回主屏幕的横条遮住页面的一部分。只有视口这样写时，页面才能画到那里：

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

这样写之后，组件不会把要读或要按的内容放在这些地方。你自己放在边缘的横条和按钮，可以用这四个变量取得被遮住的宽度：

```css
.my-bar {
  padding-bottom: calc(8px + var(--soroe-safe-bottom));
}
```

| 变量                  | 被遮住的地方             |
| --------------------- | ------------------------ |
| `--soroe-safe-top`    | 上边                     |
| `--soroe-safe-bottom` | 下边                     |
| `--soroe-safe-start`  | 手机横放时，行开始的一侧 |
| `--soroe-safe-end`    | 行结束的一侧             |

没有 `viewport-fit=cover` 时它们都是 0，浏览器会让整个页面避开这些地方。

## 检查了什么 {#what-is-checked}

所有组件的故事都在 iPhone 的尺寸下看过并量过，使用的是 Linux 上的 Chrome 和 Safari 的引擎 WebKit。

**尚未检查：** 真正的 iPhone 和 Android 手机。没有真机就无法试设备的边缘和屏幕键盘。

<!-- translated from: 0b4e04d09eb5 -->
