# ローダー

ローダーはストーリーを描画する前に動く非同期関数です。返した値は `context.loaded` にマージされ、`render`、デコレーター、`play`
から読めます。最初の描画より前に非同期で取得・計算しておきたいデータに使います。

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

ローダーはプレビューファイル、meta、ストーリーに書けます。すべてがこの順に実行され、結果はマージされます（後のキーが優先）。
[リクエストのモック](./mocking-data-and-modules/mocking-network-requests.md)を用意した後にローダーが動くので、ローダーの中の `fetch` には
ストーリーのハンドラーが応答します。

## ローダーと args の使い分け {#loaders-or-args}

できるだけ args を使ってください。args はコントロールで見て編集でき、URL で共有できます。ローダーは、非同期でしか作れない値や、args に
書くには大きすぎる値のためのものです。コンポーネントが自分で取得するデータは、ローダーで先に読み込むのではなく、リクエストをモックして
ください（[ネットワークリクエストのモック](./mocking-data-and-modules/mocking-network-requests.md)）。

<!-- translated from: cf0cf495307b -->
