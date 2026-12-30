# CSF Factories

CSF Factories 是一种编写故事的方式，每一层都由上一层创建：`definePreview()` 创建预览，`preview.meta()` 由预览创建 meta，`meta.story()`
创建故事。类型沿着这条链传递，因此无需 `Meta` 或 `StoryObj` 注解，故事就能根据组件的 props 和预览的设置进行类型检查。API 与 Storybook 的
CSF Factories（CSF Next）相同。

## 预览 {#preview}

用 `definePreview` 编写预览文件：

```ts file=.soroe/preview.ts
import { definePreview } from '@soroe/soroe';

export default definePreview({
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});
```

如果希望插件的预览部分带有类型，并在单元测试中应用，可以通过 `addons: [...]` 传入；它们的注解会在预览自身的注解之前合成。

## meta 和故事 {#meta-and-stories}

在故事文件中导入预览，并以此为基础构建。文件不需要默认导出：

```tsx file=src/components/Button.stories.tsx
import { expect, fn } from '@soroe/soroe/test';

import preview from '../../.soroe/preview';
import { Button } from './Button';

const meta = preview.meta({
  component: Button,
  args: { label: 'Save', onClick: fn() },
});

export const Primary = meta.story({ args: { primary: true } });

export const Secondary = meta.story();

// Starts from Primary's annotations and changes the size
export const PrimaryLarge = Primary.extend({ args: { size: 'large' } });

export const Clicked = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onClick).toHaveBeenCalled();
  },
});
```

meta 没有提供的必填 props 必须由故事提供：如果上例的 meta 中没有 `label`，`meta.story()` 就会出现类型错误。

`meta.story()` 也可以只接受一个 render 函数：`meta.story(() => <Button label="Hi" />)`。

`.extend()` 的合并方式与 Storybook 相同：args 浅合并，parameters 深合并（数组会被替换），装饰器、加载器、`beforeEach` 和标签则依次追加。

## 附加在故事上的测试 {#tests-attached-to-a-story}

`<Story>.test(name, fn)` 添加一个在故事渲染后运行的测试，其上下文与 play 函数相同。测试在侧边栏中显示在所属故事下方（带有 `test-fn`
标签），并在 `soroe test`、Vitest 和 bun test 中运行。文档页不显示它们。

```tsx file=src/components/LoginForm.stories.tsx
import { expect, fn } from '@soroe/soroe/test';

import preview from '../../.soroe/preview';
import { LoginForm } from './LoginForm';

const meta = preview.meta({ component: LoginForm, args: { onSubmit: fn() } });

export const Default = meta.story();

Default.test('rejects an invalid email', async ({ args, canvas, userEvent }) => {
  await userEvent.type(canvas.getByLabelText('Email'), 'nope');
  await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
  await expect(canvas.getByRole('alert')).toBeVisible();
  await expect(args.onSubmit).not.toHaveBeenCalled();
});

Default.test('submits valid credentials', async ({ args, canvas, userEvent }) => {
  await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
  await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
  await expect(args.onSubmit).toHaveBeenCalledOnce();
});
```

## 不是 props 的 args {#args-that-are-not-props}

故事需要组件不接受的 args 时（例如用于控制 `render` 函数），请用 `.type<{ args: … }>()` 声明：

```ts file=src/components/Alert.stories.ts
import preview from '../../.soroe/preview';

type Args = { message: string; tone: 'info' | 'error' };

const meta = preview.type<{ args: Args }>().meta({
  title: 'HTML/Alert',
  args: { message: 'Saved', tone: 'info' },
  render: ({ message, tone }) => `<p role="status" data-tone="${tone}">${message}</p>`,
});

export const Info = meta.story();
export const Failure = meta.story({ args: { tone: 'error', message: 'Failed' } });
```

## 读取合成后的故事 {#reading-the-composed-story}

`<Story>.composed` 是与 meta 和预览合并之后的故事，包含最终的 `args`、`argTypes`、`parameters`、`tags` 等。`<Story>.input` 是你所写的
内容。要在目录之外渲染故事，请使用[可移植故事](../api/portable-stories.md)。

## 在测试中运行故事 {#running-a-story-in-a-test}

`<Story>.run()` 渲染故事并运行到底：加载器、`beforeEach`、play 函数、`afterEach`。它需要 DOM 和渲染器，渲染器只需传入一次：

```ts file=src/components/Alert.test.ts
import { expect, test } from 'bun:test';

import { setProjectAnnotations } from '@soroe/soroe';
import * as renderer from '@soroe/soroe/vanilla';

import preview from '../../.soroe/preview';
import { Failure } from './Alert.stories';

setProjectAnnotations(preview, { renderer });

test('a failure says so', async () => {
  await Failure.run();
  expect(document.body.textContent).toContain('Failed');
});
```

`run()` 接受要替换的部分上下文，例如 `args` 或 `canvasElement`（[可移植故事](../api/portable-stories.md#running-a-story)）。

## 混用两种写法 {#mixing-styles}

工厂写法的故事和 CSF 3 对象写法的故事可以共存于同一项目，但每个文件只用一种写法。从 CSF 3 迁移文件只需机械替换：把
`satisfies Meta<…>` 和默认导出换成 `preview.meta(…)`，把每个 `export const X: Story = {…}` 换成 `export const X = meta.story({…})`。

<!-- translated from: 7599fc9505e2 -->
