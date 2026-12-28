# Interaction tests

An interaction test renders a story, acts on it like a user, and asserts on the result. In
Soroe, interaction tests are [play functions](../writing-stories/play-function.md) and tests
attached with [`.test()`](../writing-stories/csf-factories.md#tests-attached-to-a-story).

![The Interactions panel lists the steps of a login form test, all passed, with buttons to step back and forward](../images/interactions.png)

```tsx file=src/components/LoginForm.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';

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

<video src="../images/interactions.mp4" controls muted loop playsinline preload="metadata" aria-label="Running the test of a checkout page again: the form is filled in step by step while the steps appear in the Interactions panel"></video>

![The Interactions panel of a failing test: the step that failed is red, with the expected and the received value below it](../images/failing-test.webp)

The **Interactions** panel lists every query, user event and assertion with its arguments, nested
under `step()` labels. Failed assertions are shown with the expected and received values. Use the
buttons to rewind to the start, step back, step forward or run to the end; clicking a row rewinds to
it. Rewinding remounts the story and replays the calls up to that point.

## Choose when interactions run

_Added after 0.1.0-alpha.4 ([what's new](../whats-new.md))._

A story runs its interactions as soon as it opens, often faster than you can see. To look at the story
first, turn off **Run when a story opens** in the Interactions panel. Stories then wait before their first
interaction until you press **Run**, in the panel or in the toolbar, or step forward one interaction at a
time. **Remount component** takes the story back to that point.

Your browser remembers the choice. It changes nothing for `soroe test`, which always runs the interactions.

**Differs from Storybook:** Storybook always runs the play function when a story opens.

## Setup and cleanup

`beforeEach` runs before each render; return a function to clean up before the next one. It can be set
in the preview, on the meta and on a story, and runs in that order. `afterEach` runs after the play
function (story, then meta, then preview); assertions there count as part of the story. `beforeAll` in
the preview runs once before the first story.

As in Storybook, `afterEach` and the accessibility check wait until the animations and transitions on the page have
ended, for at most 5 seconds. They do not wait for animations that repeat forever.

```tsx file=.soroe/preview.tsx
import type { Preview } from '@soroe/soroe';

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

## The page between stories

`soroe test` runs many stories on one page, one after the other. Before the next story renders, the page
goes back to how the first story found it, so a story cannot change the result of another:

- Elements that a story left in `<body>` (a toast or a dialog that a play function added) are removed.
  Style sheets and scripts stay.
- `localStorage` and `sessionStorage` hold again what they held before the first story.
- The page is scrolled back to the top.

Timers and globals of your own are not reset: clean those up in `beforeEach`. A story must also stay on
the page. One that opens another address, with a link or a form, fails with that address. Call
`event.preventDefault()`, or mock the navigation.

## Unhandled errors

An error that nothing catches while the play function runs (thrown in an event handler or a timer, or
a rejected promise) fails the story, even when every assertion passed. The Interactions panel lists
them. `soroe test` also fails a story without a play function for them, when they happen before the story's
test ends. For a story where such errors are expected, set
`parameters.test.dangerouslyIgnoreUnhandledErrors: true`. Vitest reports unhandled errors itself, with
its own `dangerouslyIgnoreUnhandledErrors` option.

## Running all of them

Use [`soroe test`](./in-ci.md) to run every story in Chrome, or [Vitest / bun test](./integrations/vitest.md)
to run them with your unit tests.
