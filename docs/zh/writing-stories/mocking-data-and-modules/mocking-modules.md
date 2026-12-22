# 模拟模块

当组件导入了只能在真实应用中运行的函数（读取会话、发送分析数据、调用 SDK）时，可以在目录中替换该模块，而不必改动组件。Soroe 在打包时改写
导入，因此模拟在开发服务器、静态构建和 `soroe test` 中都有效。

## 注册要模拟的模块 {#register-the-modules-to-mock}

在预览文件中调用 `sb.mock()`，传入该模块的动态 `import()`。这些调用在构建目录时读取，因此路径要写成字符串字面量：

```ts file=.soroe/preview.ts
import { sb, type Preview } from '@soroe/soroe';

// Every exported function becomes a spy that returns undefined
sb.mock(import('../src/lib/session'));
// Spies that still call the real implementation
sb.mock(import('../src/lib/api'), { spy: true });

const preview: Preview = {};
export default preview;
```

`soroe.config.ts` 的 `mocks` 选项作用相同，并且也接受包名：

```ts file=soroe.config.ts project=config
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  mocks: ['./src/lib/analytics.ts', { path: './src/lib/api.ts', spy: true }],
});
```

## 在故事中控制模拟 {#control-the-mock-in-stories}

用 `mocked()` 获取带类型的间谍函数，并在 `beforeEach` 中设置其行为。间谍函数在每次渲染前重置，因此每个故事都从初始状态开始：

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, mocked } from '@soroe/soroe/test';

import { getCurrentUser } from '../lib/session';
import { Greeting } from './Greeting';

const meta = { component: Greeting } satisfies Meta<typeof Greeting>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Guest: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Hello, guest')).toBeInTheDocument();
  },
};

export const SignedIn: Story = {
  beforeEach: () => {
    mocked(getCurrentUser).mockReturnValue({ name: 'Ada' });
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Hello, Ada')).toBeInTheDocument();
  },
};
```

## 模拟文件 {#mock-files}

要提供手写的替代模块而不是自动生成的间谍函数，请在该模块旁边的 `__mocks__` 文件夹中放一个同名文件。对于包，请使用项目根目录下的
`__mocks__/<package name>.ts`。

```ts file=src/lib/__mocks__/analytics.ts project=config
import { fn } from '@soroe/soroe/test';

/** Records events instead of sending them. */
export const track = fn().mockName('track');
```

```tsx file=src/components/TrackedButton.stories.tsx project=config
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { track } from '../lib/analytics';

function TrackedButton() {
  return (
    <button
      type="button"
      onClick={() => {
        track('clicked');
      }}
    >
      Track me
    </button>
  );
}

const meta = { component: TrackedButton } satisfies Meta<typeof TrackedButton>;
export default meta;

export const Click: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(track).toHaveBeenCalledWith('clicked');
  },
};
```

## 须知 {#things-to-know}

- 文档页会依次渲染各个故事，使每个故事都能应用自己的模拟，但一个模块在每个页面上只有一份模拟：之后（重新渲染时）再次读取的值来自最后一个
  故事。
- 开发服务器会生成一个 `bunfig.toml`，在你自己的插件之外加上模拟插件，并用它重新启动自己。你的 `bunfig.toml` 不会被修改。

<!-- translated from: 417ad5eb1976 -->
