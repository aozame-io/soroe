# 主题

_在 0.0.3 之后添加（[新内容](../whats-new.md)）。_

Soroe UI 的每种颜色、尺寸和字体都是以 `--soroe-` 开头的 CSS 变量。修改变量，所有组件都会随之改变。

## 浅色和深色 {#light-and-dark}

主题由一个属性决定。不写时为浅色：

```html
<html data-soroe-theme="dark"></html>
```

Soroe UI 不会自动跟随系统，因为只有你的应用知道自己有没有深色主题。要跟随系统，请在 `<head>` 中、页面绘制之前运行：

```html
<script>
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    document.documentElement.dataset.soroeTheme = dark.matches ? 'dark' : 'light';
  };
  dark.addEventListener('change', apply);
  apply();
</script>
```

这个属性也可以只用于页面的一部分。文字颜色和背景会从外层继承，所以要在那里重新设置：

```tsx file=src/DarkPart.tsx live
import { Button, Heading, Stack, Switch } from '@soroe/ui/react';

const dark = {
  padding: 'var(--soroe-space-xl)',
  color: 'var(--soroe-text)',
  background: 'var(--soroe-bg)',
  borderRadius: 'var(--soroe-radius-m)',
};

export default function DarkPart() {
  return (
    <div data-soroe-theme="dark" style={dark}>
      <Stack>
        <Heading level={2}>Always dark</Heading>
        <Switch defaultChecked>Notifications</Switch>
        <Stack row>
          <Button tone="primary">Save</Button>
          <Button>Cancel</Button>
        </Stack>
      </Stack>
    </div>
  );
}
```

## 使用自己的颜色 {#your-own-colors}

在你的 CSS 中分别为浅色和深色设置变量。你的 CSS 不在级联层里，所以会优先：

```css
:root {
  --soroe-accent: #0f7b4d;
  --soroe-on-accent: #fff;
  --soroe-switch-on: #0f7b4d;
}

[data-soroe-theme='dark'] {
  --soroe-accent: #5fd39f;
  --soroe-on-accent: #0f1012;
  --soroe-switch-on: #5fd39f;
}
```

两套都要写。只写在 `:root` 上的值也会替换深色主题的值。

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

<!-- translated from: 9a202dc08b42 -->
