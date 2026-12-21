# Loaders

Loaders are async functions that run before a story renders. What they return is merged into
`context.loaded`, which `render`, decorators and `play` can read. Use them for data that has to be
fetched or computed asynchronously before the first render.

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

Loaders can be set in the preview file, on the meta and on the story. All of them run, in that order,
and their results are merged (a later key wins). They run after [request mocks](./mocking-data-and-modules/mocking-network-requests.md)
are installed, so a `fetch` inside a loader is answered by the story's handlers.

## Loaders or args?

Prefer args when you can: they are visible and editable in Controls and shareable through the URL.
Loaders are for values that must be produced asynchronously or are too large to describe as args. For
data that a component fetches itself, mock the request rather than loading it in advance (see
[Mocking network requests](./mocking-data-and-modules/mocking-network-requests.md)).
