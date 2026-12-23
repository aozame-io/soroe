# 无障碍测试

每个故事在渲染之后（以及 play 函数运行之后，因此检查的是最终状态）都会用 [axe-core](https://github.com/dequelabs/axe-core) 进行检查。违规
显示在**无障碍**面板中，并附有相关元素和规则说明的链接。

![“无障碍”面板报告某个文本框没有标签](../../images/zh/accessibility.webp)

与 Storybook 的 a11y 插件一样，这些检查由 a11y 插件 `@soroe/addon-a11y` 提供：

```sh
bun add -d @soroe/addon-a11y
```

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  addons: ['@soroe/addon-a11y'],
});
```

没有这个插件时，既没有“无障碍”面板，也没有视觉模拟器，`parameters.a11y` 会被忽略。从 Storybook 复制来的 main.ts 中如果列出了
`@storybook/addon-a11y`，在安装了本插件时就会使用它（未安装时显示警告）。axe-core 只在运行检查时加载，因此面板关闭期间不会下载。在
[可移植故事](../api/portable-stories.md)中，请像使用 Storybook 的插件一样添加本插件的注解：写
`import * as a11yAddonAnnotations from '@soroe/addon-a11y/preview'`，并调用
`setProjectAnnotations([a11yAddonAnnotations, previewAnnotations])`。

## 出现违规时让测试失败 {#failing-tests-on-violations}

`parameters.a11y.test` 决定如何处理违规：

| 值               | 效果                                             |
| ---------------- | ------------------------------------------------ |
| `'todo'`（默认） | 在面板和测试输出中报告，但不会失败               |
| `'error'`        | 在 `soroe test`、Vitest 和 bun test 中使故事失败 |
| `'off'`          | 不检查，也不加载 axe-core                        |

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    a11y: {
      test: 'error',
      // Switch single axe rules off (or on)
      rules: { region: { enabled: false } },
    },
  },
};

export default preview;
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// Known problem: report it, but do not fail CI yet
export const LowContrast: Story = {
  args: { backgroundColor: '#dddddd' },
  parameters: { a11y: { test: 'todo' } },
};
```

## 深色模式、主题和语言 {#dark-mode-themes-and-languages}

在浅色主题中清晰的文字，在深色主题中可能太淡。把要检查的外观写成[模式](./visual-testing.md#modes)，`soroe test`
就会先按原样运行每个故事一次，再在每个模式中各运行一次，包括 play 函数和无障碍检查。这不需要截图。

```tsx file=.soroe/preview.tsx project=modes
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  parameters: {
    a11y: { test: 'error' },
    visual: {
      modes: {
        light: { theme: 'light' },
        dark: { theme: 'dark' },
        // Not a global: the browser reports a dark color scheme
        'system dark': { prefersColorScheme: 'dark' },
        japanese: { locale: 'ja' },
      },
    },
  },
};

export default preview;
```

失败时会显示发生在哪个模式。每个模式大约增加一次运行的时间，因此只列出外观不同的模式。故事可以用 `disable: true`
去掉某个模式。不写模式时，一切不变。

## 配置 axe {#configuring-axe}

| 键             | 含义                                                                             |
| -------------- | -------------------------------------------------------------------------------- |
| `a11y.test`    | 如上所述的 `'todo'`、`'error'` 或 `'off'`                                        |
| `a11y.config`  | 传给 `axe.configure()`（`rules: [{ id, enabled }]` 等）                          |
| `a11y.options` | 传给 `axe.run()`，例如 `runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }` |
| `a11y.context` | 检查范围：选择器，或 `{ include, exclude }`                                      |
| `a11y.rules`   | 用 `{ '<rule id>': { enabled: false } }` 关闭规则（或重新开启）                  |
| `a11y.disable` | `true` 跳过检查，与 `test: 'off'` 相同                                           |

与 Storybook 一样，检查范围是去掉 Soroe 自身元素后的页面，并且关闭了 `region` 规则（故事不是完整的页面）。

## 查看问题所在 {#seeing-the-problem}

![选择了绿色盲的视觉滤镜菜单：仪表板上的绿色和红色徽章看起来很相似](../../images/zh/vision-filter.webp)

面板中有三个列表：**违规**、**通过**（所有元素都满足的规则）和**无法判定**（axe 无法得出结论，请自行查看；背景图片上的对比度就是常见的
例子）。测试中只有违规会计入结果。

在“无障碍”面板中，眼睛按钮会在画布上框出当前列表中的元素；点击边框会显示菜单，其中包含规则和修复方法。“跳转到元素”会把画布
滚动到该元素。

工具栏中的**视觉模拟器**以低视力或色觉异常者可能看到的样子显示故事：模糊、对比度降低、绿色盲、红色盲、蓝色盲、全色盲和灰度。它设置的是
globals 中的 `vision`，因此可以在故事中用 `globals: { vision: 'deuteranopia' }` 固定。在文档页中，只有故事会改变，周围的文字不变。

<!-- translated from: c101b1d1ffe5 -->
