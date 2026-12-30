# CSF Factories

CSF Factories is a way of writing stories where each level is created from the one above it:
`definePreview()` makes the preview, `preview.meta()` makes a meta from it, and `meta.story()` makes
stories. Types flow down that chain, so stories are type-checked against the component's props and the
preview's settings without any `Meta` or `StoryObj` annotations. It is the same API as Storybook's
CSF Factories (CSF Next).

## Preview

Write the preview file with `definePreview`:

```ts file=.soroe/preview.ts
import { definePreview } from '@soroe/soroe';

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
import { expect, fn } from '@soroe/soroe/test';

import preview from '../../.soroe/preview';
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

A story has to give the required props that the meta does not: without `label` in the meta above, `meta.story()` would be a
type error.

`meta.story()` also accepts a render function on its own: `meta.story(() => <Button label="Hi" />)`.

`.extend()` merges like Storybook does: args shallowly, parameters deeply (arrays are replaced), and
decorators, loaders, `beforeEach` and tags are concatenated.

## Tests attached to a story

`<Story>.test(name, fn)` adds a test that runs after the story renders, with the same context as a play
function. Tests appear under their story in the sidebar (tagged `test-fn`), and run in
`soroe test`, Vitest and bun test. They are not shown on docs pages.

```tsx file=src/components/LoginForm.stories.tsx
import { expect, fn } from '@soroe/soroe/test';

import preview from '../../.soroe/preview';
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
import preview from '../../.soroe/preview';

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

## Running a story in a test

`<Story>.run()` renders the story and runs it to the end: loaders, `beforeEach`, the play function,
`afterEach`. It needs a DOM and the renderer, which you pass once:

```ts file=src/components/Alert.test.ts
import { expect, test } from 'bun:test';

import { setProjectAnnotations } from '@soroe/soroe';
import * as renderer from '@soroe/soroe/vanilla';

import preview from '../../.soroe/preview';
import { Failure } from './Alert.stories';

setProjectAnnotations(preview, { renderer });

test('a failure says so', async () => {
  await Failure.run();
  expect(document.body.textContent).toContain('Failed');
});
```

`run()` takes parts of the context to replace, such as `args` or `canvasElement`
([Portable stories](../api/portable-stories.md#running-a-story)).

## Mixing styles

Factory stories and CSF 3 object stories can live in the same project, one style per file. Moving a
file from CSF 3 is mechanical: replace `satisfies Meta<…>` and the default export with
`preview.meta(…)`, and each `export const X: Story = {…}` with `export const X = meta.story({…})`.
