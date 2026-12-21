# Naming components and hierarchy

The sidebar is a tree built from story titles. A title is a path separated by slashes:
`Design System/Forms/TextField` puts the TextField component in the Forms group of the Design System
section.

## Explicit titles

Set `title` on the meta:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { Button } from './Button';

const meta = {
  title: 'Design System/Actions/Button',
  component: Button,
  args: { label: 'Button' },
} satisfies Meta<typeof Button>;

export default meta;
export const Primary: StoryObj<typeof meta> = { args: { primary: true } };
```

The title must be a string literal, because story files are indexed without running them.

## Automatic titles

Without a `title`, the path of the file is used: the folder relative to the project, without the `src/`
prefix and without the `.stories.*` suffix. `src/components/Card.stories.tsx` becomes
`Components/Card`. Change the prefix that is removed with `titlePrefix` in `web-catalog.config.ts`
(the default is `'src/'`).

## Story names

A story's name comes from its export name, split into words: `Primary` is "Primary" and
`WithLongLabel` is "With Long Label". Set `name` to choose another:

```tsx file=src/components/UserList.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { UserList } from './UserList';

const meta = { component: UserList } satisfies Meta<typeof UserList>;
export default meta;

export const Empty: StoryObj<typeof meta> = {
  name: 'No users yet',
  args: { users: [] },
};
```

## Ids and URLs

Each story has an id made of the title and the export name, lowercased and joined with dashes:
`design-system-actions-button--primary`. The sidebar links and the `?path=/story/<id>` URLs use it.
Renaming a story with `name` does not change its id; renaming the export or the title does. Set `id`
on the meta to keep URLs stable when you move a component.

The id rules match Storybook's, including for non-ASCII export names, so existing links keep working.

## Roots, groups and order

The first segment of a title is a **root**. Roots can be shown as section headings or as ordinary
folders (`sidebar.showRoots`), and the sidebar order can be set with `storySort`. Both are covered in
[Sidebar & URLs](../configure/sidebar-and-urls.md).
