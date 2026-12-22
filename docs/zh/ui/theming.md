# 主题

_在 0.0.3 之后添加（[新内容](../whats-new.md)）。_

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

在你的 CSS 中分别为浅色、深色，以及用到的 `system` 设置变量。你的 CSS 不在级联层里，所以会优先：

```css
:root,
[data-soroe-theme] {
  --soroe-accent: #0f7b4d;
  --soroe-on-accent: #fff;
  --soroe-switch-on: #0f7b4d;
}

[data-soroe-theme='dark'] {
  --soroe-accent: #5fd39f;
  --soroe-on-accent: #0f1012;
  --soroe-switch-on: #5fd39f;
}

@media (prefers-color-scheme: dark) {
  [data-soroe-theme='system'] {
    --soroe-accent: #5fd39f;
    --soroe-on-accent: #0f1012;
    --soroe-switch-on: #5fd39f;
  }
}
```

只写在 `:root` 上是不够的：`UiProvider` 在自己的元素上设置主题，那里的值离组件更近。

内置颜色有足够的对比度，你自己的颜色则不一定。请与它们所在的背景对比检查：文字（`--soroe-accent` 上的 `--soroe-on-accent`，`--soroe-bg` 和 `--soroe-surface` 上的 `--soroe-accent`）需要 4.5:1，输入框和开关的边缘需要 3:1。可以用 Soroe 的[颜色拾取器](../essentials/color-picker.md)和[无障碍测试](../writing-tests/accessibility-testing.md)检查。

## 变量一览 {#the-variables}

颜色：

- `--soroe-bg`、`--soroe-surface`、`--soroe-surface-hover`：页面、页面上的面板、指针所在的行
- `--soroe-text`、`--soroe-text-muted`：文字和辅助文字
- `--soroe-border`：线条和边框
- `--soroe-accent`、`--soroe-accent-soft`、`--soroe-on-accent`：主色、文字背后的浅主色、主色上的文字
- `--soroe-success`、`--soroe-warning`、`--soroe-danger` 以及各自的 `-soft`：表示状态，不要用作装饰
- `--soroe-button-bg`、`--soroe-button-border`、`--soroe-input-bg`、`--soroe-input-border`、`--soroe-input-text`、`--soroe-switch-on`、`--soroe-switch-off`、`--soroe-switch-knob`：只用于某一种控件

尺寸和文字，两套主题相同：

- `--soroe-space-2xs` 到 `--soroe-space-3xl`：2、4、6、8、12、16、24、32px
- `--soroe-text-s` 到 `--soroe-text-2xl`：12、14、16、20、32px
- `--soroe-weight-normal`、`--soroe-weight-medium`、`--soroe-weight-bold`：400、600、700
- `--soroe-radius-s`、`--soroe-radius-m`、`--soroe-radius-input`、`--soroe-radius-full`：圆角
- `--soroe-control-s`、`--soroe-control-m`、`--soroe-control-l`：控件高度，24、28、32px
- `--soroe-shadow-s`、`--soroe-shadow-m`：阴影
- `--soroe-motion-fast`、`--soroe-motion-slow`、`--soroe-motion-loop`：动画时长。对于在系统中选择减少动态效果的用户，全部为 0

在 [Soroe UI 目录](https://aozame-io.github.io/soroe/demo/ui/)的令牌页面可以看到所有变量和它们的值。`--soroe-base-*` 是这些名称背后的原始颜色，会在没有通知的情况下改变，请不要使用。

在自己的 CSS 中使用同样的变量，你的部分在两套主题中都会与组件协调一致。

## 字体 {#fonts}

默认使用系统字体。要使用自己的字体，请先加载，再设置变量：

```css
:root {
  --soroe-font: 'Inter', 'Noto Sans JP', system-ui, sans-serif;
  --soroe-font-mono: 'JetBrains Mono', ui-monospace, monospace;
}
```

请为应用中出现的每种文字指定字体。例如，Inter 不包含日文和中文字符。

## 修改单个组件 {#change-one-component}

大多数组件接受 `className`。请用它来调整组件在页面中的位置和宽度等：

```tsx file=src/WideButton.tsx
import { Button } from '@soroe/ui/react';

export const WideButton = () => <Button className="full-width">Continue</Button>;
```

不要针对组件自己的类名（`soroe-button-btn` 等）编写 CSS。它们属于内部细节，任何版本都可能改变。

<!-- translated from: 4d5d0080fe1a -->
