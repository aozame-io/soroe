# SvelteKit

Svelte components from a SvelteKit project render with mocked `$app/*` modules.

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';
import { sveltekit } from 'web-catalog/sveltekit';

export default defineConfig({ ...sveltekit(), title: 'Acme Blog' });
```

```toml file=bunfig.toml
[serve.static]
plugins = ["web-catalog/sveltekit/plugin"]
```

The plugin compiles `.svelte` files and replaces `$app/navigation`, `$app/state`, `$app/stores`,
`$app/environment`, `$app/paths` and `$app/forms`. It resolves `$lib` and the `kit.alias` entries of
`svelte.config.js`. `$env/static/public` and `$env/dynamic/public` are built from the `PUBLIC_*`
variables in `.env`; importing `$env/*/private` fails the build on purpose, so secrets never reach the
catalog.

`goto`, `invalidate` and the other navigation functions are spies shown in the Actions panel.
`use:enhance` stops the form submission and hands back `parameters.sveltekit.formResult`:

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
import type { Meta, StoryObj } from 'web-catalog';

import Subscribe from './Subscribe.svelte';

const meta = {
  component: Subscribe,
  parameters: { sveltekit: { page: { url: '/newsletter' } } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Success: Story = {};
export const Failure: Story = {
  parameters: { sveltekit: { formResult: { type: 'failure', status: 400 } } },
};
```

| Parameter              | Value                                                                      |
| ---------------------- | -------------------------------------------------------------------------- |
| `sveltekit.page`       | `page`: `{ url, params, route: { id }, status, error, data, form, state }` |
| `sveltekit.navigating` | `navigating`: `{ from, to, type }`                                         |
| `sveltekit.updated`    | `updated.current`                                                          |
| `sveltekit.formResult` | The `ActionResult` that `use:enhance` returns                              |

A complete project lives in [`examples/sveltekit`](../../../examples/sveltekit).

## Limitations

- `beforeNavigate`, `afterNavigate` and `onNavigate` accept callbacks but never call them (nothing
  really navigates).
- `$env/*/private` is refused on purpose.
