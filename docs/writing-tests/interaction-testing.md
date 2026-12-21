# Interaction tests

An interaction test renders a story, acts on it like a user, and asserts on the result. In
web-catalog, interaction tests are [play functions](../writing-stories/play-function.md) and tests
attached with [`.test()`](../writing-stories/csf-factories.md#tests-attached-to-a-story).

```tsx file=src/components/LoginForm.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';
import { expect, fn, waitFor } from 'web-catalog/test';

import { LoginForm } from './LoginForm';

const meta = {
  component: LoginForm,
  args: { onSubmit: fn() },
} satisfies Meta<typeof LoginForm>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ShowsAnError: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'ada');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent('Enter a valid email');
  },
};

export const Submits: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
    await userEvent.click(canvas.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(args.onSubmit).toHaveBeenCalledOnce());
  },
};
```

## Debugging in the catalog

The **Interactions** panel lists every query, user event and assertion with its arguments, nested
under `step()` labels. Failed assertions are shown with the expected and received values. Use the
buttons to rewind to the start, step back, step forward or run to the end; clicking a row rewinds to
it. Rewinding remounts the story and replays the calls up to that point.

## Setup and cleanup

`beforeEach` runs before each render; return a function to clean up before the next one. It can be set
in the preview, on the meta and on a story, and runs in that order. `afterEach` runs after the play
function (story, then meta, then preview); assertions there count as part of the story. `beforeAll` in
the preview runs once before the first story.

```tsx file=.web-catalog/preview.tsx
import type { Preview } from 'web-catalog';

const preview: Preview = {
  beforeAll: () => {
    localStorage.clear();
  },
  beforeEach: () => {
    const realNow = Date.now;
    Date.now = () => new Date('2026-01-01T09:00:00Z').getTime();
    return () => {
      Date.now = realNow;
    };
  },
};

export default preview;
```

## Mocks between stories

Before each story renders, spies are put back in their initial state. Choose how with
`parameters.test`:

| Parameter                  | Effect                  |
| -------------------------- | ----------------------- |
| (default)                  | `restoreAllMocks()`     |
| `test.mockReset: true`     | `resetAllMocks()`       |
| `test.clearMocks: true`    | `clearAllMocks()`       |
| `test.restoreMocks: false` | Leave mocks as they are |

**Not yet supported:** `parameters.test.dangerouslyIgnoreUnhandledErrors`.

## Running all of them

Use [`web-catalog test`](./in-ci.md) to run every story in Chrome, or [Vitest / bun test](./integrations/vitest.md)
to run them with your unit tests.
