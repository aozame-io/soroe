# Svelte

Svelte 5 components (runes) and `.svelte.ts` modules are compiled by a Bun bundler plugin in your
project's `bunfig.toml`:

```toml file=bunfig.toml
[serve.static]
plugins = ["@soroe/soroe/plugins/svelte"]
```

A project whose `vite.config.*` has `@sveltejs/vite-plugin-svelte` does not need it ([Projects that use Vite](../../configure/vite.md)).

```ts file=soroe.config.ts
import { defineConfig } from '@soroe/soroe';

export default defineConfig({ renderer: 'svelte', stories: ['src/**/*.stories.{ts,svelte}'] });
```

```json file=package.json
{
  "name": "svelte-catalog",
  "private": true,
  "type": "module",
  "devDependencies": { "svelte": "*", "@soroe/soroe": "*" }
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

`<style lang="scss">` and other [style languages](../../configure/styling-and-css.md#styles-in-vue-and-svelte-components)
work with their compiler installed.

The type of `$props()`, the comments in it and the defaults make the
[args table](../../writing-docs/autodocs.md#docgen) and the controls. A `<!-- @component -->` comment is
the component's description.

Declare `.svelte` imports for TypeScript once:

```ts file=src/env.d.ts
declare module '*.svelte' {
  import type { Component } from 'svelte';

  const component: Component<Record<string, unknown>>;
  export default component;
}
```

## Writing stories in Svelte

_Added after 0.0.2 ([what's new](../../whats-new.md))._

Stories can be written as Svelte markup in `*.stories.svelte` files, with the same syntax as
Storybook 11's Svelte CSF. `defineMeta()` in `<script module>` describes the component and returns
`Story`; every `<Story>` element is a story:

```svelte file=src/components/CounterMarkup.stories.svelte
<script module lang="ts">
  import { type Args, defineMeta } from '@soroe/soroe/svelte';
  import { expect, fn } from '@soroe/soroe/test';

  import Counter from './Counter.svelte';

  /** Counts clicks. */
  const { Story } = defineMeta({
    title: 'Components/Counter in Svelte',
    component: Counter,
    tags: ['autodocs'],
    args: { label: 'Clicks', onchange: fn() },
  });
</script>

{#snippet twice(args: Args<typeof Story>)}
  <Counter {...args} />
  <Counter {...args} />
{/snippet}

<Story name="Default" />

<!-- Shown in the docs, above the story. -->
<Story
  name="Big steps"
  args={{ step: 10 }}
  play={async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(args.onchange).toHaveBeenCalledWith(10);
  }}
/>

<Story name="Two of them" template={twice} />

<Story name="Fixed markup" asChild>
  <p>Not affected by args</p>
</Story>
```

- `<Story>` takes `name` or `exportName`, and the annotations of a story (`args`, `play`,
  `parameters`, `tags`...). `name`, `exportName` and `tags` must be literals, as must `title`, `id` and
  `tags` of the meta: the index is made without running the file.
- Children go to the component. With `asChild` they are the whole story. A `template` snippet, given as
  a prop or written inside `<Story>`, gets `args` and the story context. `render` of the meta is the
  snippet of the stories without their own.
- A `play` function sees the state of the component on screen. When `args` read state that changes, the
  Controls follow.
- The code shown in docs is the markup you wrote, with the current args filled in.

With [CSF Factories](../../writing-stories/csf-factories.md), take `Story` from `preview.meta()`. Its
stories can also `extend` another story of the file, by name. Use the `definePreview` of
`@soroe/soroe/svelte` in the preview file:

```ts file=.soroe/preview.ts
import { definePreview } from '@soroe/soroe/svelte';

export default definePreview({ parameters: { layout: 'centered' } });
```

```svelte file=src/components/CounterFactory.stories.svelte
<script module lang="ts">
  import preview from '../../.soroe/preview';
  import Counter from './Counter.svelte';

  const { Story } = preview.meta({ component: Counter, args: { label: 'Clicks' } });
</script>

<Story name="Big steps" args={{ step: 10 }} />
<Story name="Big and renamed" extend="Big steps" args={{ label: 'Tens' }} />
```

The syntax that Storybook 11 removed (`<Meta>`, `<Template>`, `let:args`) is not supported. The
[Vitest plugin](../../writing-tests/integrations/vitest.md) skips these files: test them with
`soroe test`.

## Writing stories in TypeScript

Args are passed as reactive props, so the component keeps its state when you change a control. A
`render` function returns `{ Component, props }`:

```ts file=src/components/Counter.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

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
