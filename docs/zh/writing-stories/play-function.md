# play 函数

play 函数在故事渲染之后运行。它像用户一样操作组件（输入、点击、用 Tab 键移动），并可以对结果进行断言。你可以用它展示需要交互才能到达的状态，
例如已填写的表单或打开的菜单，也可以用它测试行为：同一个 play 函数可以在目录、`soroe test`、Vitest 和 bun test 中运行。

## 编写 play 函数 {#writing-a-play-function}

测试辅助函数来自 `@soroe/soroe/test`，名称与 Storybook 的 `storybook/test` 相同：`expect`、`fn`、`spyOn`、`userEvent`、`within`、`screen`、
`waitFor`、`fireEvent`、Testing Library 的查询方法和 `mocked`。它们已内置在 Soroe 中，无需另外安装。

```tsx file=src/components/LoginForm.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { LoginForm } from './LoginForm';

const meta = {
  component: LoginForm,
  args: { onSubmit: fn() },
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const InvalidEmail: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'not-an-email');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent('Enter a valid email');
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const FilledIn: Story = {
  play: async ({ args, canvas, userEvent, step }) => {
    await step('Enter credentials', async () => {
      await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
      await userEvent.type(canvas.getByLabelText('Password'), 'correct horse');
    });
    await step('Submit', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    });
    await expect(args.onSubmit).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'correct horse',
    });
  },
};
```

传给 `play` 的上下文包含故事上下文的全部内容，此外还有：

| 字段            | 说明                                                                   |
| --------------- | ---------------------------------------------------------------------- |
| `canvas`        | 绑定到故事根元素的 Testing Library 查询方法（`within(canvasElement)`） |
| `canvasElement` | 故事的根元素                                                           |
| `userEvent`     | `userEvent.setup()` 的实例，其调用会被记录                             |
| `step`          | `step(label, fn)` 在“交互”面板中把调用归到一个标签下                   |
| `mount`         | 推迟渲染，直到你调用它（见下文）                                       |
| `args`          | 故事的 args，包括 `fn()` 间谍函数                                      |

对 `userEvent`、`expect` 和 `fireEvent` 的调用始终要加 `await`。它们通常会立即完成，但在“交互”面板中单步执行时，会在此暂停并等待你的
操作。

## 查询元素 {#querying-elements}

优先使用与人们所见一致的查询：`getByRole`、`getByLabelText`、`getByText`。对于异步出现的元素，请使用 `find…` 系列或 `waitFor`。渲染在故事
根元素之外的 portal 和对话框，要用 `screen`（整个文档）而不是 `canvas` 查找。

## 在故事渲染前运行代码 {#running-code-before-the-story-renders}

从上下文中解构出 `mount` 后，故事要等到你调用 `await mount()` 才会渲染。在此之前的代码会先运行，适合准备组件挂载时读取的模拟或存储。
`mount(<Something />)` 会在故事的装饰器内渲染其他内容。

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { Greeting } from './Greeting';

const meta = { component: Greeting } satisfies Meta<typeof Greeting>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Guest: Story = {
  play: async ({ mount }) => {
    document.cookie = 'user=; max-age=0';
    const canvas = await mount();
    await expect(canvas.getByText('Hello, guest')).toBeInTheDocument();
  },
};
```

如果准备工作要应用于文件或项目中的所有故事，请改用 `beforeEach`（参见[交互测试](../writing-tests/interaction-testing.md#setup-and-cleanup)）。

## 应用于所有故事的 play 函数 {#a-play-function-for-every-story}

meta 上的 `play` 会对文件中所有没有自己的 play 函数的故事运行。带有 play 函数的故事会自动获得 `play-fn` 标签，供侧边栏的标签筛选使用。

## 观察运行过程 {#watching-it-run}

打开**交互**面板，可以看到每次调用及其参数和结果，并嵌套在所属的 step 之下。用上方的按钮可以回到开头、后退或前进一步、运行到
末尾；点击某一行会回退到该处：故事会重新挂载，并重放到那一步。断言失败时，面板会把该故事标记为失败。

[交互测试](../writing-tests/interaction-testing.md)说明了如何把所有 play 函数作为测试套件运行。

<!-- translated from: 8b40ac4ea42a -->
