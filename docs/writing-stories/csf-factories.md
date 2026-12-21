# CSF Factories

CSF Factories is a way of writing stories where each level is created from the one above it:
`definePreview()` makes the preview, `preview.meta()` makes a meta from it, and `meta.story()` makes
stories. Types flow down that chain, so stories are type-checked against the component's props and the
preview's settings without any `Meta` or `StoryObj` annotations. It is the same API as Storybook's
CSF Factories (CSF Next).

## Preview

Write the preview file with `definePreview`:

```ts file=.web-catalog/preview.ts
import { definePreview } from 'web-catalog';

export default definePreview({
  parameters: { layout: 'centered' },
  tags: ['autodocs'],
});
```

Addons whose preview part you want typed and applied in unit tests can be passed as
`addons: [...]`; their annotations are composed before the preview's own.

## Meta and stories

Import the preview into the story file and build from it. The file needs no default export:

```tsx file=src/components/Button.stories.tsx
import { expect, fn } from 'web-catalog/test';

import preview from '../../.web-catalog/preview';
import { Button } from './Button';

const meta = preview.meta({
  component: Button,
  args: { label: 'Save', onClick: fn() },
});

export const Primary = meta.story({ args: { primary: true } });

export const Secondary = meta.story();

// Starts from Primary's annotations and changes the size
export const PrimaryLarge = Primary.extend({ args: { size: 'large' } });

export const Clicked = meta.story({
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onClick).toHaveBeenCalled();
  },
});
```

`meta.story()` also accepts a render function on its own: `meta.story(() => <Button label="Hi" />)`.

`.extend()` merges like Storybook does: args shallowly, parameters deeply (arrays are replaced), and
decorators, loaders, `beforeEach` and tags are concatenated.

## Tests attached to a story

`<Story>.test(name, fn)` adds a test that runs after the story renders, with the same context as a play
function. Tests appear under their story in the sidebar (tagged `test-fn`), and run in
`web-catalog test`, Vitest and bun test. They are not shown on docs pages.

```tsx file=src/components/LoginForm.stories.tsx
import { expect, fn } from 'web-catalog/test';

import preview from '../../.web-catalog/preview';
import { LoginForm } from './LoginForm';

const meta = preview.meta({ component: LoginForm, args: { onSubmit: fn() } });

export const Default = meta.story();

Default.test('rejects an invalid email', async ({ args, canvas, userEvent }) => {
  await userEvent.type(canvas.getByLabelText('Email'), 'nope');
  await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
  await expect(canvas.getByRole('alert')).toBeVisible();
  await expect(args.onSubmit).not.toHaveBeenCalled();
});

Default.test('submits valid credentials', async ({ args, canvas, userEvent }) => {
  await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
  await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
  await expect(args.onSubmit).toHaveBeenCalledOnce();
});
```

## Args that are not props

When a story needs args that the component does not take (for example to drive a `render` function),
declare them with `.type<{ args: … }>()`:

```ts file=src/components/Alert.stories.ts
import preview from '../../.web-catalog/preview';

type Args = { message: string; tone: 'info' | 'error' };

const meta = preview.type<{ args: Args }>().meta({
  title: 'HTML/Alert',
  args: { message: 'Saved', tone: 'info' },
  render: ({ message, tone }) => `<p role="status" data-tone="${tone}">${message}</p>`,
});

export const Info = meta.story();
export const Failure = meta.story({ args: { tone: 'error', message: 'Failed' } });
```

## Reading the composed story

`<Story>.composed` gives the story after merging it with its meta and the preview: its final `args`,
`argTypes`, `parameters`, `tags` and so on. `<Story>.input` is what you wrote. To render a story outside
the catalog, use [portable stories](../api/portable-stories.md).

**Not yet supported:** `<Story>.run()`, which renders and plays a story in one call. Use
`composeStories` in unit tests instead.

## Mixing styles

Factory stories and CSF 3 object stories can live in the same project, one style per file. Moving a
file from CSF 3 is mechanical: replace `satisfies Meta<…>` and the default export with
`preview.meta(…)`, and each `export const X: Story = {…}` with `export const X = meta.story({…})`.
