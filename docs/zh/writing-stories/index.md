# 如何编写故事

故事文件是一个 ES 模块，包含一个默认导出（meta），以及每个故事一个的具名导出。本页依次介绍文件的各个部分，下面列出的页面则深入说明各项
功能。

## 故事文件的位置 {#where-story-files-go}

默认情况下，Soroe 查找 `src/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}` 和 `stories/**/*.stories.{ts,tsx,js,jsx,mjs,svelte}`。可以在
`soroe.config.ts` 中用 `stories` 更改 glob：

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  stories: ['src/**/*.stories.tsx', 'packages/*/src/**/*.stories.tsx'],
});
```

生成侧边栏时，故事文件**不会被运行**，只会被读取，因此目录启动很快，某个文件出错也不会影响其他文件的显示。请在文件中把 `title`、`tags`、
`name` 以及 `includeStories` / `excludeStories` 写成普通字面量，以便用这种方式读取。

## 默认导出 {#the-default-export}

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';

const meta = {
  // Where the component appears in the sidebar (optional, see "Naming components")
  title: 'Components/Button',
  // The component the stories render, and that docs pages describe
  component: Button,
  // Args, parameters, decorators, loaders, tags... shared by every story below
  args: { label: 'Button', onClick: fn() },
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

export const Secondary: Story = {};

export const Large: Story = {
  name: 'Large size',
  args: { size: 'large', label: 'A large button' },
};
```

## 具名导出就是故事 {#named-exports-are-stories}

每个具名导出都会成为一个故事。显示名称取自导出名（`Primary`、`SecondaryAction` →“Secondary Action”），可以用 `name` 另行指定。不是故事的
导出（辅助函数、测试数据）可以在 meta 中用 `excludeStories` 排除，或用 `includeStories` 选取故事，两者都接受导出名数组或正则表达式：

```tsx file=src/components/UserList.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { UserList } from './UserList';

export const sampleUsers = [
  { id: '1', name: 'Ada' },
  { id: '2', name: 'Grace' },
];

const meta = {
  component: UserList,
  excludeStories: /^sample/,
} satisfies Meta<typeof UserList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { users: [] } };
export const TwoUsers: Story = { args: { users: sampleUsers } };
```

## 故事对象和函数 {#story-objects-and-functions}

故事通常是对象（CSF 3）。较早的函数形式（导出一个接收 args 的 render 函数）仍然可用：

```tsx file=src/components/Legacy.stories.tsx
import type { Meta, Story } from '@soroe/soroe';

import { Button, type ButtonProps } from './Button';

const meta: Meta<ButtonProps> = { title: 'Legacy/Button', component: Button };
export default meta;

export const Basic: Story<ButtonProps> = (args) => <Button {...args} />;
Basic.args = { label: 'Function story' };
```

还有一种工厂写法，故事由预览文件构建，类型也由它推导，参见 [CSF Factories](./csf-factories.md)。

## 在一个故事中使用另一个故事 {#using-one-story-in-another}

故事是普通对象，因此可以重用它们的 args：

```tsx file=src/components/Toolbar.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';
import * as ButtonStories from './Button.stories';

const meta = { title: 'Components/Toolbar', component: Button } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Toolbar: Story = {
  args: { label: 'unused' },
  render: () => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button {...ButtonStories.default.args} {...ButtonStories.Primary.args} label="Save" />
      <Button {...ButtonStories.default.args} label="Cancel" />
    </div>
  ),
};
```

## 接下来阅读 {#read-next}

- [Args](./args.md)：输入、合成和 URL 格式
- [Parameters](./parameters.md)：功能和插件的静态设置
- [装饰器](./decorators.md)：包裹层、provider 和上下文
- [play 函数](./play-function.md)：用脚本执行交互
- [加载器](./loaders.md)：渲染前的异步数据
- [标签](./tags.md)：故事出现在哪里
- [组件命名与层级](./naming-components-and-hierarchy.md)
- [多个组件的故事](./stories-for-multiple-components.md)
- [模拟数据和模块](./mocking-data-and-modules/index.md)
- [CSF Factories](./csf-factories.md)
- [TypeScript](./typescript.md)

<!-- translated from: 8ec366c2e309 -->
