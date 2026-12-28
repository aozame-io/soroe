# 交互测试

交互测试渲染一个故事，像用户一样操作它，并对结果进行断言。在 Soroe 中，交互测试就是 [play 函数](../writing-stories/play-function.md)，以及用
[`.test()`](../writing-stories/csf-factories.md#tests-attached-to-a-story) 附加的测试。

![“交互”面板列出登录表单测试的各个步骤，全部通过，并有后退和前进按钮](../../images/zh/interactions.webp)

```tsx file=src/components/LoginForm.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';

import { LoginForm } from './LoginForm';

const meta = {
  component: LoginForm,
  args: { onSubmit: fn() },
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ShowsAnError: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'ada');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent('Enter a valid email');
  },
};

export const Submits: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledOnce());
  },
};
```

## 在目录中调试 {#debugging-in-the-catalog}

<video src="../../images/zh/interactions.mp4" controls muted loop playsinline preload="metadata" aria-label="重新运行结账页面测试的视频：表单被逐步填写，步骤依次出现在交互面板中"></video>

![失败测试的交互面板：失败的步骤显示为红色，下方是期望值和实际值](../../images/zh/failing-test.webp)

**交互**面板列出每个查询、用户事件和断言及其参数，并嵌套在 `step()` 的标签下。失败的断言会显示期望值和实际值。用按钮可以回到开头、
后退一步、前进一步或运行到末尾；点击某一行会回退到该处。回退时会重新挂载故事，并重放到那一步为止的调用。

## 选择何时运行交互 {#choose-when-interactions-run}

_0.1.0-alpha.4 之后新增（[更新内容](../whats-new.md)）。_

故事一打开就会运行交互，往往快得看不清。如果想先看故事最初的样子，请在交互面板中关闭**打开故事时运行**。之后故事会停在第一个交互之前，
直到你按下面板或工具栏中的运行按钮，或逐步前进。**重新挂载组件**会让故事回到这个状态。

浏览器会记住这个选择。它不影响 `soroe test`，后者始终会运行交互。

**与 Storybook 的区别**：Storybook 在打开故事时始终运行 play 函数。

## 准备与清理 {#setup-and-cleanup}

`beforeEach` 在每次渲染之前运行；返回一个函数，可以在下一次渲染之前进行清理。它可以写在预览、meta 和故事中，并按这个顺序运行。`afterEach` 在
play 函数之后运行（依次为故事、meta、预览），其中的断言也算作故事的一部分。预览中的 `beforeAll` 在第一个故事之前运行一次。

与 Storybook 一样，`afterEach` 和无障碍检查会等待页面上的动画和过渡结束，最多等待 5 秒。无限重复的动画不会等待。

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

const preview: Preview = {
  beforeAll: () => {
    localStorage.clear();
  },
  beforeEach: () => {
    const realNow = Date.now;
    Date.now = () => new Date('2026-01-01T09:00:00Z').getTime();
    return () => {
      Date.now = realNow;
    };
  },
};

export default preview;
```

## 故事之间的模拟 {#mocks-between-stories}

每个故事渲染之前，间谍函数会恢复到初始状态。用 `parameters.test` 选择恢复方式：

| 参数                       | 效果                |
| -------------------------- | ------------------- |
| （默认）                   | `restoreAllMocks()` |
| `test.mockReset: true`     | `resetAllMocks()`   |
| `test.clearMocks: true`    | `clearAllMocks()`   |
| `test.restoreMocks: false` | 保持模拟原样        |

## 故事之间的页面 {#the-page-between-stories}

`soroe test` 在同一个页面上依次运行许多故事。在渲染下一个故事之前，页面会恢复到第一个故事开始前的状态，因此一个故事不会改变另一个故事的结果：

- 移除故事留在 `<body>` 中的元素（play 函数添加的提示或对话框）。样式表和脚本会保留。
- `localStorage` 和 `sessionStorage` 恢复为第一个故事开始前的内容。
- 页面滚动回顶部。

定时器和你自己的全局变量不会重置：请在 `beforeEach` 中清理。故事还必须留在页面上。通过链接或表单打开其他地址的故事会失败，并报告该地址。
请调用 `event.preventDefault()`，或模拟导航。

## 未处理的错误 {#unhandled-errors}

play 函数运行期间，如果出现未被捕获的错误（在事件处理程序或定时器中抛出，或 Promise 被拒绝），即使所有断言都通过，故事也会失败。
“交互”面板会列出这些错误。没有 play 函数的故事，如果在测试结束之前出现此类错误，`soroe test` 也会判定失败。对于预期会出现此类错误的故事，请设置 `parameters.test.dangerouslyIgnoreUnhandledErrors: true`。Vitest 会自行报告
未处理的错误，并有自己的 `dangerouslyIgnoreUnhandledErrors` 选项。

## 运行全部测试 {#running-all-of-them}

用 [`soroe test`](./in-ci.md) 在 Chrome 中运行所有故事，或用 [Vitest / bun test](./integrations/vitest.md) 与单元测试一起运行。

<!-- translated from: e495da6483e3 -->
