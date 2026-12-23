# 控件（Controls）

“控件”面板显示故事 args 的表单。更改值后，故事会用新值重新渲染，而不会重新挂载，并且该值会记录在 URL 中。可以用它尝试各种边界情况（空标签、很长的标签），
而不必为每种情况编写故事。

![Button 故事的“控件”面板：label 为文本输入框，variant 为单选按钮，size 为下拉选择](../../images/zh/controls.webp)

<video src="../../images/zh/controls.mp4" controls muted loop playsinline preload="metadata" aria-label="在控件面板中输入新标签并选择其他 variant 的视频：按钮立即变化"></video>

## 推断的控件 {#inferred-controls}

每个 arg 根据其值获得控件：

| 值                      | 控件                                     |
| ----------------------- | ---------------------------------------- |
| 布尔值                  | 开关                                     |
| 数值                    | 数字输入框                               |
| 字符串                  | 文本输入框                               |
| 看起来像颜色的字符串    | 颜色选择器                               |
| `Date`                  | 日期和时间选择器                         |
| 对象或数组              | 树形编辑器（可切换为 JSON 文本）         |
| 函数（`fn()` 间谍函数） | 无（记录在“操作”面板中）                 |
| 带有 `options` 的 arg   | 4 个选项以内为单选按钮，更多则为下拉选择 |

与 Storybook 一样，Soroe 还会读取 meta 的 `component` 的 props（docgen），因此 `args` 中没有值的 prop 也会根据其类型获得控件：`'sm' | 'md' | 'lg'` 这样的字符串字面量
联合类型为单选按钮（5 个值以内，更多则为下拉选择），TypeScript 的 `enum` 以及 `boolean | null` 这样包含 `null` 的联合类型也是如此，`boolean` 为开关，`number` 和 `string` 为输入框，对象和数组为 树形编辑器，函数则没有控件。读取的内容参见
[Docgen](../writing-docs/autodocs.md#docgen)。你写的 `argTypes` 始终优先。

与 Storybook 一样，对象和数组以树的形式显示。点击某个值即可就地编辑：输入的内容按 JSON 解析（`41`、`true`、`null`、`["a"]`），
不是 JSON 时则作为文本。对象或数组的 **+** 按钮添加一项，垃圾桶按钮删除一项，铅笔按钮可在树和整个值的 JSON 文本之间切换。

## 用 argTypes 选择控件 {#choosing-controls-with-argtypes}

![放在右侧的横幅控件面板：文本框、滑块、复选框、对象编辑器、带色板的颜色、单选按钮、开关和日期输入框，分为三组](../../images/zh/controls-kinds.webp)

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button', primary: false, size: 'medium' },
  argTypes: {
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    backgroundColor: { control: { type: 'color', presetColors: ['#3d4fd6', '#e5484d'] } },
    label: { description: 'Text inside the button', table: { category: 'Content' } },
    disabled: { control: 'boolean', table: { category: 'State' } },
    // Shown only when another arg matches
    primary: { if: { arg: 'disabled', truthy: false } },
  },
} satisfies Meta<typeof Button>;

export default meta;
export const Playground: StoryObj<typeof meta> = {};
```

控件类型：`text`、`number`、`range`（带 `min`、`max`、`step`）、`boolean`、`color`（带 `presetColors`）、`date`、`object`、`select`、`multi-select`、`radio`、`inline-radio`、
`check`、`inline-check`、`file`（带 `accept`；arg 得到的是所选文件的对象 URL 数组）。`labels` 更改选项在 UI 中的名称。`control: false` 隐藏某个 arg 的控件。

- **分组**：`table.category` 把各行归到一个标题下，`table.subcategory` 在其中再加一级标题。
- **只读行**：`table.readonly` 显示控件，但不允许修改。
- **没有值的 args**：布尔值、数值、字符串或对象类型的 arg 没有值时，显示按钮（“设置布尔值”“设置数值”“设置字符串”“设置对象”）而不是输入框，这样就能像
  Storybook 一样区分“未设置”和 `false`。按下按钮会设为 `false`、`0`、`''` 或 `{}`（数组为 `[]`）。没有值的 `range` 从最小值开始，并显示 `--`。
- **条件行**：`if: { arg: 'name' }` 仅在该 arg 为真值时显示控件；可以加上 `truthy: false`、`exists`、`eq` 或 `neq` 细化条件，或用 `{ global: 'theme', eq: 'dark' }` 判断
  globals。
- **映射**：`mapping` 把选项的键转换为传给故事的值（参见 [Args](../writing-stories/args.md#mapping-to-complex-values)）。

`argTypes` 字段的完整列表见 [ArgTypes 参考](../api/arg-types.md)。

## 配置面板 {#configuring-the-panel}

`parameters.controls` 可以针对故事、组件或整个目录更改面板的显示方式：

```tsx file=src/components/ConfiguredControls.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  title: 'Controls/Configured',
  component: Button,
  args: { label: 'Save', primary: true, backgroundColor: '#3d4fd6' },
  parameters: {
    controls: {
      // Show the Description and Default columns too
      expanded: true,
      // 'alpha' or 'requiredFirst'
      sort: 'alpha',
      // Names, or a regular expression
      exclude: /^on[A-Z]/,
      // Arg names that get a color or date control when nothing else is set
      matchers: { color: /(background|color)$/i, date: /Date$/ },
      // Swatches for every color control
      presetColors: ['#3d4fd6', '#e5484d', { color: '#16161d', title: 'Ink' }],
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

| 键                  | 效果                                                                           |
| ------------------- | ------------------------------------------------------------------------------ |
| `expanded`          | `true` 显示每个 arg 的说明和默认值                                             |
| `sort`              | `'none'`（默认，按 `argTypes` 和 `args` 的顺序）、`'alpha'`、`'requiredFirst'` |
| `include`           | 只有这些 args 显示为行：名称数组或正则表达式                                   |
| `exclude`           | 这些 args 不显示：名称数组或正则表达式                                         |
| `matchers`          | 与 arg 名称匹配的正则表达式 `{ color, date }`                                  |
| `presetColors`      | 供没有自行设置的颜色控件使用的色板                                             |
| `disableSaveFromUI` | `true` 隐藏[将更改保存到文件](#saving-changes-to-the-story-file)的按钮         |
| `disable`           | `true` 对该故事关闭面板                                                        |

要隐藏单个控件，请使用 `argTypes.<name>.control: false` 或 `table: { disable: true }`。

## 将更改保存到故事文件 {#saving-changes-to-the-story-file}

![在控件面板中更改值后，底部的栏提供“更新故事”“新建故事”和“重置”](../../images/zh/save-story.webp)

在 `soroe dev` 中，只要有值与故事的 args 不同，面板底部就会出现一个栏：

- **更新故事**把更改的值写入文件中该故事的 `args`。
- **新建故事**会询问导出名，并在同一文件的末尾添加该故事的副本，使用当前显示的值。之后目录会打开它。
- **重置**恢复为文件中的值。

只会改写 args：故事中的注释、JSX 和 `fn()` 间谍函数都保持原样。如果项目中有 [Prettier](https://prettier.io) 及其配置，会用它格式化文件。

有些故事不会被改写，并会显示消息说明原因。例如，`args` 必须是直接写在故事中的对象（不能是 `args: Primary.args`），并且只能根据故事对象新建故事，不能根据 CSF 2 的
函数新建。函数和元素无法在控件中输入，因此不会写入。

要隐藏该栏，请对故事、组件，或在预览文件中对整个目录，将 `parameters.controls.disableSaveFromUI` 设为 `true`。构建后的目录中不会显示该栏。

<!-- translated from: 87aab25d927b -->
