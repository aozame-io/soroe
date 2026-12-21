# Mocking providers

Components that read React context (a theme, a store, a query client, the current user) render
incorrectly, or not at all, without the provider above them. Supply it with a
[decorator](../decorators.md).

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

Pass the provider's value through parameters, so each story can choose it while the decorator stays in
one place:

```tsx file=.web-catalog/preview.tsx
import type { Preview } from 'web-catalog';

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
import type { Meta, StoryObj } from 'web-catalog';
import { expect } from 'web-catalog/test';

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

To switch a provider from the toolbar instead (a theme or a locale), read a global in the decorator;
see [Toolbars & globals](../../essentials/toolbars-and-globals.md).
