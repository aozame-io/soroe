# プロバイダーのモック

React のコンテキスト（テーマ、ストア、クエリクライアント、現在のユーザー）を読むコンポーネントは、プロバイダーで囲まれていないと
正しく描画されないか、まったく描画されません。プロバイダーは[デコレーター](../decorators.md)で渡してください。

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

プロバイダーの値を parameters で渡すと、デコレーターは 1 つのまま、ストーリーごとに値を選べます。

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

プロバイダー（テーマやロケール）をツールバーから切り替えるには、デコレーターで globals を読みます。
[ツールバーと globals](../../essentials/toolbars-and-globals.md) を見てください。

<!-- translated from: 83215cd98cee -->
