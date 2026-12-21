# Play function

A play function runs after a story renders. It drives the component the way a user would (typing,
clicking, tabbing) and can assert on the result. Use it to show states that need interaction, such as
a filled-in form or an open menu, and to test behavior: the same play function runs in the catalog, in
`web-catalog test` and in Vitest or bun test.

## Writing a play function

The testing helpers come from `web-catalog/test`, with the same names as in Storybook's
`storybook/test`: `expect`, `fn`, `spyOn`, `userEvent`, `within`, `screen`, `waitFor`, `fireEvent`,
the Testing Library queries and `mocked`. They are bundled with web-catalog, so there is nothing else
to install.

```tsx file=src/components/LoginForm.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';
import { expect, fn } from 'web-catalog/test';

import { LoginForm } from './LoginForm';

const meta = {
  component: LoginForm,
  args: { onSubmit: fn() },
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const InvalidEmail: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'not-an-email');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent('Enter a valid email');
    await expect(args.onSubmit).not.toHaveBeenCalled();
  },
};

export const FilledIn: Story = {
  play: async ({ args, canvas, userEvent, step }) => {
    await step('Enter credentials', async () => {
      await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
      await userEvent.type(canvas.getByLabelText('Password'), 'correct horse');
    });
    await step('Submit', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    });
    await expect(args.onSubmit).toHaveBeenCalledWith({
      email: 'ada@example.com',
      password: 'correct horse',
    });
  },
};
```

The context passed to `play` contains everything in the story context plus:

| Field           | What it is                                                                          |
| --------------- | ----------------------------------------------------------------------------------- |
| `canvas`        | Testing Library queries bound to the story's root element (`within(canvasElement)`) |
| `canvasElement` | The story's root element                                                            |
| `userEvent`     | A `userEvent.setup()` instance whose calls are recorded                             |
| `step`          | `step(label, fn)` groups calls under a label in the Interactions panel              |
| `mount`         | Delays rendering until you call it (see below)                                      |
| `args`          | The story's args, including the `fn()` spies                                        |

Always `await` the calls to `userEvent`, `expect` and `fireEvent`. They usually finish at once, but
when you step through a story in the Interactions panel they pause and wait for you.

## Querying elements

Prefer queries that match what people see: `getByRole`, `getByLabelText`, `getByText`. Use the
`find…` variants, or `waitFor`, for elements that appear asynchronously. Portals and dialogs rendered
outside the story root are found with `screen` (the whole document) instead of `canvas`.

## Running code before the story renders

Destructure `mount` from the context and the story is not rendered until you call `await mount()`.
Anything before that call runs first, which is the place to prepare mocks or storage the component
reads on mount. `mount(<Something />)` renders something else inside the story's decorators.

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';
import { expect } from 'web-catalog/test';

import { Greeting } from './Greeting';

const meta = { component: Greeting } satisfies Meta<typeof Greeting>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Guest: Story = {
  play: async ({ mount }) => {
    document.cookie = 'user=; max-age=0';
    const canvas = await mount();
    await expect(canvas.getByText('Hello, guest')).toBeInTheDocument();
  },
};
```

For setup that should run for every story of a file or project, use `beforeEach` instead (see
[Interaction tests](../writing-tests/interaction-testing.md#setup-and-cleanup)).

## A play function for every story

A `play` on the meta runs for every story of the file that has no play function of its own. Stories
with a play function get the `play-fn` tag automatically, which the sidebar's tag filter uses.

## Watching it run

Open the **Interactions** panel to see each call with its arguments and result, nested under its
step. Use the controls at the top to go back to the start, step backward or forward, or run to the end,
and click a row to rewind to it: the story is remounted and replayed up to that point. A failing
assertion marks the story as failed in the panel.

[Interaction tests](../writing-tests/interaction-testing.md) explains how to run all play functions
as a test suite.
