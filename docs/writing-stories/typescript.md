# TypeScript

Soroe is written in TypeScript and Bun runs story files as TypeScript directly; there is no
compiler to configure. Types for stories come from the `@soroe/soroe` package.

## Typing CSF 3 stories

Use `satisfies Meta<typeof Component>` for the meta and `StoryObj<typeof meta>` for stories.
TypeScript then checks every arg against the component's props, and knows which required props the
meta already supplies, so stories do not have to repeat them:

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' }, // `label` is required by Button and provided here
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// @ts-expect-error -- `size` only accepts 'small' | 'medium' | 'large'
export const Wrong: Story = { args: { size: 'huge' } };
```

When neither the meta nor the story gives a required prop, the story is a type error. Give the prop in the `args` of the meta
when every story needs it. A story whose `render` does not read the args needs none either: type that one as
`StoryObj<typeof Button>`, which leaves every arg optional.

Args that are not props go into the type of the meta: `satisfies Meta<ButtonProps & { note: string }>`. The stories take
them too.

`Meta<typeof Button>` with a type annotation (`const meta: Meta<typeof Button> = …`) also works, but
loses the knowledge of which args the meta provides.

## Stories without a component

When stories render something other than one component, describe the args yourself:

```ts file=src/components/Banner.stories.ts
import type { Meta, StoryObj } from '@soroe/soroe';

type Args = { text: string; dismissible: boolean };

const meta: Meta<Args> = {
  title: 'HTML/Banner',
  args: { text: 'Welcome back', dismissible: false },
  render: ({ text, dismissible }) =>
    `<div role="status">${text}${dismissible ? ' <button>Dismiss</button>' : ''}</div>`,
};

export default meta;
export const Default: StoryObj<Args> = {};
export const Dismissible: StoryObj<Args> = { args: { dismissible: true } };
```

## Other types

| Type                                        | For                                       |
| ------------------------------------------- | ----------------------------------------- |
| `Preview`                                   | The default export of `.soroe/preview.ts` |
| `Decorator`, `Loader`… (`LoaderFunction`)   | Functions shared between files            |
| `StoryContext`, `PlayContext`               | The context of render, decorators, play   |
| `ArgTypes`, `Args`, `Parameters`, `Globals` | Building blocks                           |
| `UserConfig`                                | What `defineConfig()` accepts             |

[CSF Factories](./csf-factories.md) infer all of this from the preview and need no annotations.

## Type checking

Run your usual checker (`tsc --noEmit`, or `bun check` on Bun 1.5). Files compiled by bundler
plugins, such as `.vue` and `.svelte`, need a module declaration; see the
[Vue](../get-started/frameworks/vue.md) and [Svelte](../get-started/frameworks/svelte.md) pages.

Your `tsconfig.json` needs no settings for Soroe. Bun runs Soroe from its TypeScript sources, but
the packages also ship type declarations (`.d.ts`), and those are what your checker reads. It
works with any `lib` and `target`, with `moduleResolution` set to `bundler`, `node16` or
`nodenext`, and writing stories does not need `@types/bun`.
