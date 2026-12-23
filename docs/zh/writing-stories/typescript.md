# TypeScript

Soroe 用 TypeScript 编写，Bun 直接以 TypeScript 运行故事文件，无需配置编译器。故事的类型来自 `@soroe/soroe` 包。

## 为 CSF 3 故事添加类型 {#typing-csf-3-stories}

meta 使用 `satisfies Meta<typeof Component>`，故事使用 `StoryObj<typeof meta>`。TypeScript 会根据组件的 props 检查每个 arg，并且知道 meta
已经提供了哪些必填 props，因此故事无需重复书写：

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' }, // `label` is required by Button and provided here
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// @ts-expect-error -- `size` only accepts 'small' | 'medium' | 'large'
export const Wrong: Story = { args: { size: 'huge' } };
```

带类型注解的 `Meta<typeof Button>`（`const meta: Meta<typeof Button> = …`）也可以使用，但会丢失 meta 提供了哪些 args 的信息。

## 没有组件的故事 {#stories-without-a-component}

如果故事渲染的不是单个组件，请自己描述 args：

```ts file=src/components/Banner.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';

type Args = { text: string; dismissible: boolean };

const meta: Meta<Args> = {
  title: 'HTML/Banner',
  args: { text: 'Welcome back', dismissible: false },
  render: ({ text, dismissible }) =>
    `<div role="status">${text}${dismissible ? ' <button>Dismiss</button>' : ''}</div>`,
};

export default meta;
export const Default: StoryObj<Args> = {};
export const Dismissible: StoryObj<Args> = { args: { dismissible: true } };
```

## 其他类型 {#other-types}

| 类型                                         | 用途                           |
| -------------------------------------------- | ------------------------------ |
| `Preview`                                    | `.soroe/preview.ts` 的默认导出 |
| `Decorator`、`Loader` 等（`LoaderFunction`） | 在文件之间共享的函数           |
| `StoryContext`、`PlayContext`                | render、装饰器和 play 的上下文 |
| `ArgTypes`、`Args`、`Parameters`、`Globals`  | 基础类型                       |
| `UserConfig`                                 | `defineConfig()` 接受的内容    |

[CSF Factories](./csf-factories.md) 会从预览推导出所有这些类型，不需要注解。

## 类型检查 {#type-checking}

照常运行你的类型检查器（`tsc --noEmit`，或 Bun 1.5 的 `bun check`）。

Soroe 以 TypeScript 源码发布，因此类型检查器会按你项目的选项读取这些源码。它需要最新的库类型、Bun 的类型（`bun add -d @types/bun`）以及面向打包器的模块解析：

```json
{
  "compilerOptions": {
    "lib": ["ESNext", "DOM"],
    "types": ["bun"],
    "module": "ESNext",
    "moduleResolution": "bundler"
  }
}
```

如果 `lib` 较旧（如 `ES2022`），或者没有 `@types/bun`，检查器会在 `node_modules/@soroe/soroe` 下的文件中报错，`skipLibCheck` 也无法隐藏这些错误。

由打包器插件编译的文件（如 `.vue` 和 `.svelte`）需要模块声明，参见
[Vue](../get-started/frameworks/vue.md) 和 [Svelte](../get-started/frameworks/svelte.md) 页面。

<!-- translated from: 552d87aaac28 -->
