# 加载器

加载器（loader）是在故事渲染之前运行的异步函数。其返回值会合并到 `context.loaded` 中，`render`、装饰器和 `play` 都可以读取。首次渲染之前
必须异步获取或计算的数据适合使用它。

```tsx file=src/components/UserList.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { UserList, type User } from './UserList';

async function loadUsers(): Promise<User[]> {
  // A real loader might call fetch(); request mocks answer it in the catalog
  await new Promise((resolve) => setTimeout(resolve, 10));
  return [
    { id: '1', name: 'Ada' },
    { id: '2', name: 'Grace' },
  ];
}

const meta = {
  component: UserList,
  args: { users: [] },
} satisfies Meta<typeof UserList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Loaded: Story = {
  loaders: [async () => ({ users: await loadUsers() })],
  render: (args, { loaded }) => <UserList {...args} users={loaded?.['users'] ?? []} />,
};
```

加载器可以写在预览文件、meta 和故事中。它们会按这个顺序全部运行，结果会合并（靠后的键优先）。它们在安装
[请求模拟](./mocking-data-and-modules/mocking-network-requests.md)之后运行，因此加载器中的 `fetch` 由故事的处理程序响应。

## 用加载器还是 args？ {#loaders-or-args}

尽可能使用 args：它们在“控件”面板中可见、可编辑，还能通过 URL 分享。加载器用于必须异步产生的值，或过大而不适合写成 args 的值。对于组件自己
获取的数据，请模拟请求，而不是提前加载（参见[模拟网络请求](./mocking-data-and-modules/mocking-network-requests.md)）。

<!-- translated from: cf0cf495307b -->
