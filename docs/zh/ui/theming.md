# 主题

Soroe UI 的每种颜色、尺寸和字体都是以 `--soroe-` 开头的 CSS 变量。修改变量，所有组件都会随之改变。

## 浅色和深色 {#light-and-dark}

默认是浅色主题。要更改时，给 `UiProvider` 传入 `dark`，或传入 `system` 以跟随设备的设置。在其内部的任何地方都可以用 `useUi` 更改，
并在 `onChange` 中保存选择：

```tsx file=src/ThemedApp.tsx
import { SegmentedControl, UiProvider, useUi, type Theme } from '@soroe/ui/react';

const THEMES: { id: Theme; title: string }[] = [
  { id: 'light', title: 'Light' },
  { id: 'dark', title: 'Dark' },
  { id: 'system', title: 'System' },
];
const saved = THEMES.find(({ id }) => id === localStorage.getItem('theme'))?.id ?? 'system';

function ThemeSwitch() {
  const { theme, setTheme } = useUi();
  return <SegmentedControl label="Theme" items={THEMES} selected={theme} onSelect={setTheme} />;
}

export function ThemedApp() {
  return (
    <UiProvider theme={saved} onChange={({ theme }) => localStorage.setItem('theme', theme)}>
      <ThemeSwitch />
    </UiProvider>
  );
}
```

更改主题不会重新绘制组件，只有 CSS 变量会变化。

### 在服务器上绘制的页面 {#pages-drawn-on-a-server}

请把主题也写在 `<html>` 元素上。这样在 JavaScript 运行之前，首次绘制就是正确的：

```tsx nocheck
<html lang="en" data-soroe-theme={theme}>
  <body>
    <UiProvider theme={theme}>{children}</UiProvider>
  </body>
</html>
```

如果用户可以选择主题，服务器需要知道他们的选择。例如在 `onChange` 中把它保存到 cookie。使用 `system` 时则什么都不需要。

### 页面的一部分 {#a-part-of-the-page}

放在另一个 `UiProvider` 里的 `UiProvider` 只改变你传入的内容。背景请自己绘制：

```tsx file=src/DarkPart.tsx live
import { Button, Heading, Stack, Switch, UiProvider } from '@soroe/ui/react';

const box = {
  padding: 'var(--soroe-space-xl)',
  background: 'var(--soroe-bg)',
  borderRadius: 'var(--soroe-radius-m)',
};

export default function DarkPart() {
  return (
    <UiProvider theme="dark">
      <div style={box}>
        <Stack>
          <Heading level={2}>Always dark</Heading>
          <Switch defaultChecked>Notifications</Switch>
          <Stack row>
            <Button tone="primary">Save</Button>
            <Button>Cancel</Button>
          </Stack>
        </Stack>
      </div>
    </UiProvider>
  );
}
```

## 使用自己的颜色 {#your-own-colors}

_0.1.0-alpha.4 之后新增（[更新内容](../whats-new.md)）_

把 `tokens` 传给 `UiProvider`：颜色、圆角、尺寸和字体。颜色可以是两套主题共用的一个值，也可以每套主题各一个：

```tsx file=src/OwnLook.tsx live
import { Button, Stack, Switch, UiProvider, type Tokens } from '@soroe/ui/react';

const tokens: Tokens = {
  accent: { light: '#0f7b4d', dark: '#5fd39f' },
  radius: 10,
  controlHeight: 36,
};

export default function OwnLook() {
  return (
    <UiProvider tokens={tokens}>
      <Stack row>
        <Button tone="primary">Save</Button>
        <Button>Cancel</Button>
        <Switch defaultChecked>Notifications</Switch>
      </Stack>
    </UiProvider>
  );
}
```

- 与颜色配套的颜色会自动得出：它上面的文字（黑或白，取对比度更高的一个）、文字背后的浅色，以及 `accentText`，即调整到可以作为文字阅读的主色。如果你自己传入，则使用你的值。
- `radius`、`controlHeight` 和 `fontSize` 的单位是 px，更小和更大的一级会随之改变。`iconStyle` 是[图标的样式](./icons.md#styles)：`'line'`、`'solid'` 或 `'duotone'`。`iconCorners: 'sharp'` 让图标变成锐角，`iconStroke` 是线条粗细，`iconTone` 是双色调的填充浓度，在 0.2 不合适时才写。
- 内部的 `UiProvider` 会继承它们，只改变你传给它的令牌。
- 更改令牌不会重新绘制内部的组件。请把对象放在组件之外或 state 中。

在开关、滑块等只靠颜色表示状态的地方，颜色与页面背景的对比度需要达到 3:1。浅黄色在浅色主题中达不到，所以这些组件会使用更深的色调；在深色主题中，深色则会变亮。按钮保持你传入的颜色。

令牌会写入 `style` 属性。如果你的 Content-Security-Policy 禁止它，请使用 CSS。

### 在 CSS 中设置 {#in-css}

也可以在你的 CSS 中分别为浅色、深色，以及用到的 `system` 设置变量。你的 CSS 不在级联层里，所以会优先：

```css
:root,
[data-soroe-theme] {
  --soroe-accent: #0f7b4d;
  --soroe-on-accent: #fff;
}

[data-soroe-theme='dark'] {
  --soroe-accent: #5fd39f;
  --soroe-on-accent: #0f1012;
}

@media (prefers-color-scheme: dark) {
  [data-soroe-theme='system'] {
    --soroe-accent: #5fd39f;
    --soroe-on-accent: #0f1012;
  }
}
```

只写在 `:root` 上是不够的：`UiProvider` 在自己的元素上设置主题，那里的值离组件更近。用 CSS 设置时不会自动计算配套的颜色，请检查 `--soroe-accent` 上的 `--soroe-on-accent`，以及 `--soroe-bg` 和 `--soroe-surface` 上的 `--soroe-accent-text`（不设置时与主色相同）是否达到 4.5:1。

## 变量一览 {#the-variables}

颜色：

- `--soroe-bg`、`--soroe-surface`、`--soroe-surface-raised`、`--soroe-surface-hover`：页面、页面上的面板、更上层的卡片和菜单（深色下稍亮）、指针所在的行
- `--soroe-text`、`--soroe-text-muted`：文字和辅助文字
- `--soroe-border`：线条和边框
- `--soroe-accent`、`--soroe-accent-soft`、`--soroe-on-accent`、`--soroe-accent-text`：主色、文字背后的浅主色、主色上的文字、用作文字的主色（不修改时与主色相同）
- `--soroe-accent-mark`、`--soroe-on-accent-mark`：在复选框等只靠颜色表示的地方使用的主色，以及它上面的内容
- `--soroe-success`、`--soroe-warning`、`--soroe-danger` 以及各自的 `-soft`：表示状态，不要用作装饰。`--soroe-on-danger` 是 `--soroe-danger` 上的文字
- `--soroe-button-bg`、`--soroe-button-border`、`--soroe-input-bg`、`--soroe-input-border`、`--soroe-input-text`、`--soroe-switch-on`、`--soroe-switch-off`、`--soroe-switch-knob`：只用于某一种控件

尺寸和文字，两套主题相同：

- `--soroe-space-2xs` 到 `--soroe-space-3xl`：2、4、6、8、12、16、24、32px
- `--soroe-text-s` 到 `--soroe-text-2xl`：12、14、16、20、32px
- `--soroe-weight-normal`、`--soroe-weight-medium`、`--soroe-weight-bold`：400、600、600
- `--soroe-radius-s`、`--soroe-radius-m`、`--soroe-radius-input`、`--soroe-radius-full`：圆角
- `--soroe-control-s`、`--soroe-control-m`、`--soroe-control-l`、`--soroe-control-xl`：控件高度，24、28、32、40px
- `--soroe-shadow-s`、`--soroe-shadow-m`：阴影
- `--soroe-motion-fast`、`--soroe-motion-slow`、`--soroe-motion-loop`：动画时长。对于在系统中选择减少动态效果的用户，全部为 0
- `--soroe-motion-wait`：显示“加载中”之前等待的时长，0.3 秒。对于选择减少动态效果的用户也保持不变

在 [Soroe UI 目录](https://aozame-io.github.io/soroe/demo/ui/)的令牌页面可以看到所有变量和它们的值。`--soroe-base-*` 是这些名称背后的原始颜色，会在没有通知的情况下改变，请不要使用。

在自己的 CSS 中使用同样的变量，你的部分在两套主题中都会与组件协调一致。

## 字体 {#fonts}

默认使用系统字体。

### Soroe UI 的字体 {#the-typeface-of-soroe-ui}

_0.0.5 之后新增（[更新内容](../whats-new.md)）_

Soroe UI 带有自己的字体，与 Soroe 界面所用的相同：Geist 和 Geist Mono，只含拉丁字母，两者合计 43 KB。
在应用的任意位置导入一次：

```ts nocheck
import '@soroe/ui/fonts.css';
```

`--soroe-font` 和 `--soroe-font-mono` 把这些字体排在最前面，所以不需要再改别的。日文和中文仍使用系统字体，或你自己加载的字体。
不导入这个文件的应用不会带上任何字体。

### 自己的字体 {#your-own-fonts}

要使用自己的字体，请先加载，再在[令牌](#your-own-colors)中作为 `font` 和 `fontMono` 传入，或者设置变量：

```css
:root {
  --soroe-font: 'Inter', 'Noto Sans JP', system-ui, sans-serif;
  --soroe-font-mono: 'JetBrains Mono', ui-monospace, monospace;
}
```

请为应用中出现的每种文字指定字体。例如，Inter 不包含日文和中文字符。

## 动效 {#motion}

_0.0.5 之后新增（[更新内容](../whats-new.md)）。_

组件只在需要说明内容从哪里来、到哪里去时才会移动：

- 对话框、抽屉和轻提示在出现和消失时都有动画。菜单、选项列表、弹出框和工具提示只在出现时有动画，消失时立即消失
- 所选标签页或 `SegmentedControl` 选项的标记会滑动到下一个所选项
- `SortableList` 的行和仍然显示的轻提示会滑动到新的位置
- 在支持的浏览器中，`Disclosure` 会按内容高度展开和收起。`Progress` 和 `Meter` 会平滑变化到新的值

对于在系统中选择减少动态效果的用户，一切都不会移动。要对所有人关闭动画，请把时长设为 0：

```css
:root {
  --soroe-motion-fast: 0s;
  --soroe-motion-slow: 0s;
}
```

关闭的对话框或轻提示在淡出的 0.15 秒内仍留在页面中。在测试中，请等待它消失，例如使用 `waitFor`。打开的内容可以立即作为可见元素找到。

## 修改单个组件 {#change-one-component}

_0.1.0-alpha.4 之后新增（[更新内容](../whats-new.md)）_

按钮、输入框等大多数控件接受 `size`（`s`、`m` 或 `l`）和 `accent`。链接、标签页、进度条、计量条和日历只接受 `accent`：

```tsx file=src/OwnButtons.tsx live
import { Button, Stack, TextField } from '@soroe/ui/react';

export default function OwnButtons() {
  return (
    <Stack>
      <Stack row>
        <Button size="s">Small</Button>
        <Button>Medium</Button>
        <Button size="l" tone="primary">
          Large
        </Button>
        <Button tone="primary" accent={{ light: '#b3261e', dark: '#ffb4ab' }}>
          Another color
        </Button>
      </Stack>
      <TextField aria-label="City" size="l" style={{ maxWidth: '20rem' }} />
    </Stack>
  );
}
```

与 `tokens` 一样，颜色上的文字会自动变为黑色或白色。请用 `accent` 传达含义，例如用于登录的服务的品牌色；整个应用的外观请用 `tokens` 设置。

`className` 和 `style` 用来调整组件在页面中的位置和宽度等。与 `accent` 一起使用时，`style` 必须是对象。

不要针对组件自己的类名（`soroe-button-btn` 等）编写 CSS。它们属于内部细节，任何版本都可能改变。

<!-- translated from: 44d1d419ad74 -->
