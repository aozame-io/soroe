# 模拟 provider

读取 React 上下文（主题、store、查询客户端、当前用户）的组件，如果外层没有 provider，就无法正确渲染，甚至完全无法渲染。请用
[装饰器](../decorators.md)提供它。

```tsx file=src/user.tsx
import { createContext, useContext, type ReactNode } from 'react';

export type User = { name: string; role: 'admin' | 'member' };

const UserContext = createContext<User | undefined>(undefined);

export function UserProvider({ user, children }: { user: User | undefined; children: ReactNode }) {
  return <UserContext value={user}>{children}</UserContext>;
}

export const useUser = () => useContext(UserContext);
```

```tsx file=src/components/AdminBadge.tsx
import { useUser } from '../user';

export function AdminBadge() {
  const user = useUser();
  return user?.role === 'admin' ? <strong>Admin</strong> : <span>Member</span>;
}
```

通过 parameters 传入 provider 的值，这样装饰器只需写在一处，而每个故事都可以选择自己的值：

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

import { UserProvider, type User } from '../src/user';

const preview: Preview = {
  parameters: { user: { name: 'Ada', role: 'member' } satisfies User },
  decorators: [
    (Story, { parameters }) => (
      <UserProvider user={parameters['user']}>
        <Story />
      </UserProvider>
    ),
  ],
};

export default preview;
```

```tsx file=src/components/AdminBadge.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { AdminBadge } from './AdminBadge';

const meta = { component: AdminBadge } satisfies Meta<typeof AdminBadge>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Member: Story = {};

export const Admin: Story = {
  parameters: { user: { name: 'Grace', role: 'admin' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Admin')).toBeInTheDocument();
  },
};
```

如果要从工具栏切换 provider（主题或区域设置），请在装饰器中读取 globals，参见
[工具栏与 globals](../../essentials/toolbars-and-globals.md)。

<!-- translated from: 83215cd98cee -->
