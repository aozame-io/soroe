# Svelte

Svelte 5 components (runes) and `.svelte.ts` modules are compiled by a Bun bundler plugin in your
project's `bunfig.toml`:

```toml file=bunfig.toml
[serve.static]
plugins = ["web-catalog/plugins/svelte"]
```

```ts file=web-catalog.config.ts
import { defineConfig } from 'web-catalog';

export default defineConfig({ renderer: 'svelte', stories: ['src/**/*.stories.ts'] });
```

```json file=package.json
{
  "name": "svelte-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "svelte": "*", "web-catalog": "*" }
}
```

```svelte file=src/components/Counter.svelte
<script lang="ts">
  type Props = { label: string; step?: number; onchange?: (value: number) => void };

  let { label, step = 1, onchange }: Props = $props();
  let count = $state(0);
</script>

<button
  type="button"
  onclick={() => {
    count += step;
    onchange?.(count);
  }}
>
  {label}: {count}
</button>
```

As with `vite-plugin-svelte`, packages are resolved through their `svelte` export condition first,
so component libraries that publish only that condition (`"svelte": "./dist/index.js"`) work.

Declare `.svelte` imports for TypeScript once:

```ts file=src/env.d.ts
declare module '*.svelte' {
  import type { Component } from 'svelte';

  const component: Component<Record<string, unknown>>;
  export default component;
}
```

## Writing stories

Args are passed as reactive props, so the component keeps its state when you change a control. A
`render` function returns `{ Component, props }`:

```ts file=src/components/Counter.stories.ts
import type { Meta, StoryObj } from 'web-catalog';
import { fn } from 'web-catalog/test';

import Counter from './Counter.svelte';

type Args = { label: string; step: number; onchange: (value: number) => void };

const meta: Meta<Args> = {
  title: 'Components/Counter',
  component: Counter,
  args: { label: 'Clicks', step: 1, onchange: fn() },
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

export const BigSteps: Story = {
  render: (args) => ({ Component: Counter, props: { ...args, step: 10 } }),
};
```

A decorator can also return `{ Component, props }`. That component receives the story as its
`children` snippet, to place with `{@render children()}`.
