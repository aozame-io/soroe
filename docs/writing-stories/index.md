# How to write stories

A story file is an ES module with a default export (the meta) and one named export per story. This
page walks through the parts of that file; the pages below go deeper into each feature.

## Where story files go

By default, web-catalog looks for `src/**/*.stories.{ts,tsx,js,jsx,mjs}` and
`stories/**/*.stories.{ts,tsx,js,jsx,mjs}`. Change the globs with `stories` in
`web-catalog.config.ts`:

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({
  stories: ['src/**/*.stories.tsx', 'packages/*/src/**/*.stories.tsx'],
});
```

Story files are read **without running them** to build the sidebar, so the catalog starts quickly and
one broken file does not hide the others. Keep `title`, `tags`, `name` and `includeStories` /
`excludeStories` as plain literals in the file so they can be read that way.

## The default export

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';
import { fn } from 'web-catalog/test';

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

## Named exports are stories

Each named export becomes a story. The export name becomes the display name (`Primary`,
`SecondaryAction` → "Secondary Action"); set `name` to choose another. Exports that are not stories
(helpers, test data) can be left out with `excludeStories` or picked with `includeStories` on the meta,
using an array of export names (regular expressions are not supported yet):

```tsx file=src/components/UserList.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { UserList } from './UserList';

export const sampleUsers = [
  { id: '1', name: 'Ada' },
  { id: '2', name: 'Grace' },
];

const meta = {
  component: UserList,
  excludeStories: ['sampleUsers'],
} satisfies Meta<typeof UserList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { users: [] } };
export const TwoUsers: Story = { args: { users: sampleUsers } };
```

## Story objects and functions

A story is normally an object (CSF 3). The older function form, where the export is a render function
that takes args, still works:

```tsx file=src/components/Legacy.stories.tsx
import type { Meta, Story } from 'web-catalog';

import { Button, type ButtonProps } from './Button';

const meta: Meta<ButtonProps> = { title: 'Legacy/Button', component: Button };
export default meta;

export const Basic: Story<ButtonProps> = (args) => <Button {...args} />;
Basic.args = { label: 'Function story' };
```

There is also a factory style where stories are built from the preview file and get their types from
it; see [CSF Factories](./csf-factories.md).

## Using one story in another

Stories are plain objects, so you can reuse their args:

```tsx file=src/components/Toolbar.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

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

## Read next

- [Args](./args.md): inputs, composition and the URL format
- [Parameters](./parameters.md): static settings for features and addons
- [Decorators](./decorators.md): wrappers, providers and context
- [Play function](./play-function.md): scripted interactions
- [Loaders](./loaders.md): async data before rendering
- [Tags](./tags.md): where stories show up
- [Naming components and hierarchy](./naming-components-and-hierarchy.md)
- [Stories for multiple components](./stories-for-multiple-components.md)
- [Mocking data and modules](./mocking-data-and-modules/index.md)
- [CSF Factories](./csf-factories.md)
- [TypeScript](./typescript.md)
