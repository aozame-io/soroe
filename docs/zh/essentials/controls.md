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
| 函数（`fn()` 间谍函数） | 记录在“操作”面板中，并可编写 JavaScript  |
| 带有 `options` 的 arg   | 4 个选项以内为单选按钮，更多则为下拉选择 |

与 Storybook 一样，Soroe 还会读取 meta 的 `component` 的 props（docgen），因此 `args` 中没有值的 prop 也会根据其类型获得控件：`'sm' | 'md' | 'lg'` 这样的字符串字面量
联合类型为单选按钮（5 个值以内，更多则为下拉选择），TypeScript 的 `enum` 以及 `boolean | null` 这样包含 `null` 的联合类型也是如此，由 `as const` 的数组或对象得到的联合类型（如 `(typeof SIZES)[number]`、`keyof typeof tones`，常量在另一个文件中也可以）同样如此，`boolean` 为开关，`number` 和 `string` 为输入框，对象和数组为 树形编辑器，函数则为编写 JavaScript 的输入框。读取的内容参见
[Docgen](../writing-docs/autodocs.md#docgen)。你写的 `argTypes` 始终优先。

与 Storybook 一样，对象和数组以树的形式显示。点击某个值即可就地编辑：输入的内容按 JSON 解析（`41`、`true`、`null`、`["a"]`），
不是 JSON 时则作为文本。对象或数组的 **+** 按钮添加一项，垃圾桶按钮删除一项，铅笔按钮可在树和整个值的 JSON 文本之间切换。

## 为函数编写 JavaScript {#writing-javascript-for-a-function}

`onClick` 这样的函数 arg 带有**编写 JavaScript** 按钮。点击后会打开一个输入框，其中已有一个空函数。停止输入后，故事会立即使用你写的代码：

```js nocheck
(event) => {
  event.currentTarget.textContent = 'Saved';
};
```

- 调用仍会列在[操作](./actions.md)面板中，`fn()` 间谍函数也仍会记录调用。
- 代码带有语法颜色。按 <kbd>Tab</kbd> 增加两个空格，按 <kbd>Shift</kbd>+<kbd>Tab</kbd> 减少缩进，换行时保持缩进。要用键盘离开输入框，请先按 <kbd>Esc</kbd>，再按 <kbd>Tab</kbd>。
- **恢复原样**会让该 arg 重新使用故事自己的函数。浏览器的撤销功能可以逐步撤销。
- 代码中的错误以及调用时的错误会显示在输入框下方。组件仍留在页面上，该调用返回 `undefined`。要查看组件如何处理失败，请返回被拒绝的 Promise（`async () => { throw new Error('no') }`）。
- 请编写 JavaScript，不支持 TypeScript 和 JSX。代码可以使用页面中已有的内容（`document`、`fetch`、`console`），但不能使用故事文件中导入的内容。
- 代码不会写入 URL，因此打开链接不会运行他人的代码。打开其他故事或重新加载页面后，代码会消失。如需保留，请复制到故事中。
- 如果页面的 Content-Security-Policy 禁止 `unsafe-eval`，则无法运行代码，输入框下方会给出提示。

使用 `control: false` 或 `table: { readonly: true }` 时不会显示该按钮。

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
`check`、`inline-check`、`function`、`file`（带 `accept`；arg 得到的是所选文件的对象 URL 数组）。`labels` 更改选项在 UI 中的名称。`control: false` 隐藏某个 arg 的控件。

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

| 键             | 效果                                                                           |
| -------------- | ------------------------------------------------------------------------------ |
| `expanded`     | `true` 显示每个 arg 的说明和默认值                                             |
| `sort`         | `'none'`（默认，按 `argTypes` 和 `args` 的顺序）、`'alpha'`、`'requiredFirst'` |
| `include`      | 只有这些 args 显示为行：名称数组或正则表达式                                   |
| `exclude`      | 这些 args 不显示：名称数组或正则表达式                                         |
| `matchers`     | 与 arg 名称匹配的正则表达式 `{ color, date }`                                  |
| `presetColors` | 供没有自行设置的颜色控件使用的色板                                             |
| `disable`      | `true` 对该故事关闭面板                                                        |

要隐藏单个控件，请使用 `argTypes.<name>.control: false` 或 `table: { disable: true }`。

<!-- translated from: f581f157cc93 -->
