# Mocking modules

When a component imports a function that only works in the real application (reading a session,
sending analytics, calling an SDK), replace the module in the catalog without touching the component.
web-catalog rewrites the import while bundling, so the mock applies on the dev server, in static
builds and in `web-catalog test`.

## Register the modules to mock

Call `sb.mock()` in the preview file, with a dynamic `import()` of the module. The calls are read when
the catalog is built, so write the path as a string literal:

```ts file=.web-catalog/preview.ts
import { sb, type Preview } from 'web-catalog';

// Every exported function becomes a spy that returns undefined
sb.mock(import('../src/lib/session'));
// Spies that still call the real implementation
sb.mock(import('../src/lib/api'), { spy: true });

const preview: Preview = {};
export default preview;
```

The `mocks` option of `web-catalog.config.ts` does the same, and also accepts package names:

```ts file=web-catalog.config.ts project=config
import { defineConfig } from 'web-catalog';

export default defineConfig({
  mocks: ['./src/lib/analytics.ts', { path: './src/lib/api.ts', spy: true }],
});
```

## Control the mock in stories

Use `mocked()` to reach the spy with its types, and set its behavior in `beforeEach`. Spies are reset
before every render, so each story starts from a clean state:

```tsx file=src/components/Greeting.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';
import { expect, mocked } from 'web-catalog/test';

import { getCurrentUser } from '../lib/session';
import { Greeting } from './Greeting';

const meta = { component: Greeting } satisfies Meta<typeof Greeting>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Guest: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Hello, guest')).toBeInTheDocument();
  },
};

export const SignedIn: Story = {
  beforeEach: () => {
    mocked(getCurrentUser).mockReturnValue({ name: 'Ada' });
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Hello, Ada')).toBeInTheDocument();
  },
};
```

## Mock files

To provide a hand-written replacement instead of automatic spies, put a file with the same name in a
`__mocks__` folder next to the module. For a package, use `__mocks__/<package name>.ts` at the
project root.

```ts file=src/lib/__mocks__/analytics.ts project=config
import { fn } from 'web-catalog/test';

/** Records events instead of sending them. */
export const track = fn().mockName('track');
```

```tsx file=src/components/TrackedButton.stories.tsx project=config
import type { Meta, StoryObj } from 'web-catalog';
import { expect } from 'web-catalog/test';

import { track } from '../lib/analytics';

function TrackedButton() {
  return (
    <button
      type="button"
      onClick={() => {
        track('clicked');
      }}
    >
      Track me
    </button>
  );
}

const meta = { component: TrackedButton } satisfies Meta<typeof TrackedButton>;
export default meta;

export const Click: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(track).toHaveBeenCalledWith('clicked');
  },
};
```

## Things to know

- Docs pages render their stories one after another so each gets its mocks, but a module has one
  mock per page: values read again later (on re-render) are those of the last story.
- The dev server restarts itself with a generated `bunfig.toml` that adds the mocking plugin to your
  own plugins. Your `bunfig.toml` is not modified.
