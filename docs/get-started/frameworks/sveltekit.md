# SvelteKit

Svelte components from a SvelteKit project render with mocked `$app/*` modules.

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';
import { sveltekit } from '@soroe/soroe/sveltekit';

export default defineConfig({ ...sveltekit(), title: 'Acme Blog' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/sveltekit/plugin"]
```

The plugin compiles `.svelte` files and replaces `$app/navigation`, `$app/state`, `$app/stores`,
`$app/environment`, `$app/paths` and `$app/forms`. It resolves `$lib` and the `kit.alias` entries of
`svelte.config.js`, including SvelteKit's `'name/*': 'path/*'` form. `$env/static/public` and `$env/dynamic/public` are built from the `PUBLIC_*`
variables in `.env`; importing `$env/*/private` fails the build on purpose, so secrets never reach the
catalog.

As in Storybook 11, the mocks are set up in a story's `beforeEach` (there is no `parameters.sveltekit`;
setting it is an error), and every mock goes back to its default before each story:

- `page`, `navigating` and `updated` from `$app/state` are writable.
- Every function of `$app/navigation` is a spy, listed in the Actions panel as
  `$app/navigation::goto` and so on. Clicking a link does not navigate; it calls `link` from
  `@soroe/soroe/sveltekit/navigation.mock`. New windows (`target="_blank"`), `download` links and
  clicks with a modifier key or the middle button are left to the browser.
- `use:enhance` handles `method="post"` forms: instead of a server, it calls `formAction` from
  `@soroe/soroe/sveltekit/forms.mock`, then follows SvelteKit's flow for the result (reset the form and
  `refreshAll()` on success, `page.form` / `page.status`, `goto` for a redirect, `page.error`).
- `afterNavigate` is called once after mounting; `setAfterNavigate()` sets the navigation it receives.

```svelte file=src/lib/Subscribe.svelte
<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';

  let message = $state('');
</script>

<form
  method="POST"
  use:enhance={() => async ({ result }) => {
    message = result.type === 'success' ? 'Subscribed' : 'Something went wrong';
  }}
>
  <input name="email" type="email" aria-label="Email" />
  <button>Subscribe</button>
  {#if message}<p role="status">{message}</p>{/if}
  <small>{page.url.pathname}</small>
</form>
```

```ts file=src/lib/Subscribe.stories.ts
import { page } from '$app/state';
import type { Meta, StoryObj } from '@soroe/soroe';
import { formAction } from '@soroe/soroe/sveltekit/forms.mock';
import { expect } from '@soroe/soroe/test';

import Subscribe from './Subscribe.svelte';

const meta = {
  component: Subscribe,
  beforeEach: () => {
    page.url = new URL('/newsletter', globalThis.location.origin);
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'a@example.com');
    await userEvent.click(canvas.getByRole('button', { name: 'Subscribe' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('Subscribed');
    await expect(formAction).toHaveBeenCalledOnce();
  },
};

export const Failure: Story = {
  beforeEach: () => {
    formAction.mockResolvedValue({ type: 'failure', status: 400 });
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Subscribe' }));
    await expect(await canvas.findByRole('status')).toHaveTextContent('Something went wrong');
  },
};
```

Stories can also be [written in Svelte](./svelte.md#writing-stories-in-svelte), in
`*.stories.svelte` files. Import `defineMeta` from `@soroe/soroe/svelte`.

A complete project lives in [`examples/sveltekit`](../../../examples/sveltekit).

## Limitations

- `beforeNavigate`, `onNavigate` and `snapshot` accept callbacks but never call them.
- `static/` is not served automatically; add `staticDirs: ['static']`.
- On a docs page, stories that set the same mock share it. Storybook reports this with an error;
  Soroe does not yet.
- `$env/*/private` is refused on purpose.
