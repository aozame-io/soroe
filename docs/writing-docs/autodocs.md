# Autodocs

Add the `autodocs` tag to a component's stories and Soroe generates a docs page for it. The page
is listed first under the component in the sidebar, named "Docs".

![A generated docs page: the component's name, its first story and the table of its args](../images/autodocs.png)

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

/**
 * Buttons start an action. Use **one** primary button per view.
 *
 * - Secondary buttons for neutral actions
 * - Disabled buttons only when the reason is visible nearby
 */
const meta = {
  component: Button,
  tags: ['autodocs'],
  args: { label: 'Button' },
  argTypes: {
    size: { description: 'How much room the button takes', options: ['small', 'medium', 'large'] },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The main action of a view. */
export const Primary: Story = { args: { primary: true } };

export const Secondary: Story = {
  parameters: { docs: { description: { story: 'For everything that is not the main action.' } } },
};
```

To give every component a page, put the tag in the preview file (`tags: ['autodocs']`), and opt single
files out with `tags: ['!autodocs']`.

## What the page contains

From top to bottom:

1. the component's title;
2. its description: the JSDoc comment above the meta, or `parameters.docs.description.component`;
3. the first story, rendered, with a "Show code" toggle;
4. the args table of that story, with controls: changing a value renders the story again;
5. every other story, each with its name, its JSDoc comment (or
   `parameters.docs.description.story`), the rendered story and its source.

Comments are written in Markdown. They are read from the source file without running it.

## Which stories are shown

A story is left out of the page when it:

- is a test (written with `.test()`);
- uses `mount` in its play function (it needs the play function to render);
- has `parameters.docs.disable: true`;
- has a tag configured with `hideFromAutodocs` in `soroe.config.ts`.

If some stories of the file carry the `autodocs` tag themselves, only those are shown.

Docs pages render their stories one after another, so module mocks and request handlers apply to each
story in turn.

## Args table

The table lists each arg with its description, its type and its default value, grouped by
`table.category`. Values come from the component's props ([docgen](#docgen)), from `argTypes` and from
the args themselves. Describe props with `argTypes.<name>.description` and
`table: { type: { summary }, defaultValue: { summary } }` where the inferred information is not enough.
Hide a row with `table: { disable: true }`.

The controls are those of the [Controls panel](../essentials/controls.md). An edit changes the story, its
code under "Show code", and every other place the page shows that story. The button in a row brings that
arg back, the one in the table's head all of them. Edits stay on this page: they are not in the URL. A
story in an iframe of its own (`docs.story.inline: false`) does not follow them.

_Controls on docs pages were added after 0.1.0-alpha.1 ([what's new](../whats-new.md))._

`parameters.docs.controls` shapes the table with `include`, `exclude` (names or a regular expression)
and `sort` (`'alpha'`, `'requiredFirst'`). With `subcomponents` on the meta, the table gets a tab per
component ([Subcomponents](../writing-stories/stories-for-multiple-components.md#subcomponents)).

## Docgen

As in Storybook, the props of the meta's `component` (and of `subcomponents`) become argTypes: their
type, whether they are required, their JSDoc description (the text before the first `@tag`, as
TypeScript reads it) and their default value (from destructuring, else a `@default` tag). They fill the args
table and the Controls panel (a prop whose JSDoc has `@ignore` is left out), and the component's own JSDoc is the page description when the meta has
none. `argTypes` written in stories, metas or the preview take precedence.

When the meta has no `component`, Storybook's rule picks one: the JSX component the story file
imports whose name the title contains (`title: 'Button'` and `<Button>`, also `<Radio.Group>` for
`title: 'Radio'`), the outermost one if several match. Components a package exports (a design system
in `node_modules`) get docgen too, read from the package's type declarations (`.d.ts`): plain
functions, `FC` / `forwardRef` / `memo` types, polymorphic and factory component types, and statics
such as `Radio.Group`. As in Storybook, props that come in bulk from a package type with more than
30 of them (DOM attributes, style props) are left out unless that type is the component's own props
type, and `ref` is not listed. The dev server reads a package component's declarations when a story
first needs them (and the rest while it is idle), so starting it doesn't wait for them.

| Renderer                | Read from                                                                                                                                                                                                                                                                                                                          |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React, Preact, hono/jsx | The component's source at build time: function, arrow, `FC<P>`, `memo` and `forwardRef` components; `type` / `interface` props (also `&`, `Omit`, `Pick`, `Partial`, imported types); destructuring defaults                                                                                                                       |
| Vue                     | `<script setup>`: `defineProps<T>()`, `withDefaults`, destructured defaults, `defineEmits` (an "events" category), `defineModel` (a prop and its `update:` event), the slots of `defineSlots<T>()` and of the template's `<slot>` tags ("slots") and what `defineExpose` exposes ("exposed"); otherwise the runtime `props` option |
| Svelte                  | `$props()`: its TypeScript type or JSDoc `@type` / `@typedef`, defaults and `$bindable`; without runes, `export let` props, dispatched and forwarded events, and slots. The description is the `<!-- @component -->` comment                                                                                                       |
| Lit, custom elements    | The class behind the tag: `@property()` or `static properties`, fields, methods, dispatched events, base classes and mixins, and the class's JSDoc (`@slot`, `@csspart`, `@cssprop`, `@cssstate`, `@fires`, `@attr`)                                                                                                               |
| HTML                    | Nothing, as in Storybook                                                                                                                                                                                                                                                                                                           |

For `renderer: 'lit'`, the element is looked up by its tag name (the meta's `component` and
`subcomponents`): in the project's
[Custom Elements Manifest](https://github.com/webcomponents/custom-elements-manifest) (the one the
framework's `customElementsManifest` option names, else the one `package.json` names in
`customElements`), then in the source files the story file imports, then in those the preview file
does. Rows are grouped as in Storybook: attributes, properties, events,
methods, slots, CSS custom properties, parts and states. Their arg names set that part of the element,
see [Lit](../get-started/frameworks/lit.md#args).

```ts file=soroe.config.ts project=manifest
import { defineConfig } from '@soroe/soroe';

export default defineConfig({
  framework: { name: 'lit', options: { customElementsManifest: './dist/custom-elements.json' } },
});
```

A manifest that the preview file hands over with `setCustomElementsManifest()` comes before all of
these. Storybook 11 deprecates that call for the option above, and so does Soroe: it is exported from
`@soroe/soroe` so that a preview file that still calls it keeps working.

Types are read from the source text, without running the TypeScript checker, so generics and
conditional types are shown by name rather than expanded (`ClassNames<ButtonFactory>` where Storybook
shows `Partial<Record<…>>`), and a project component's props from packages (for example
`React.ButtonHTMLAttributes`) are left out. The
dev server reads docgen when it starts; restart it to see changed prop types in the table. Turn
docgen off with `typescript: { reactDocgen: false }` in `soroe.config.ts`, as in Storybook's
`main.ts`.

## Customizing the page

| Parameter                    | Effect                                                                                                        |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `docs.description.component` | Replaces the component description                                                                            |
| `docs.description.story`     | Replaces a story's description                                                                                |
| `docs.source`                | How source is shown ([Code panel](./code-panel.md))                                                           |
| `docs.canvas.sourceState`    | `'shown'` opens "Show code", `'none'` removes it (`'hidden'`: closed)                                         |
| `docs.story.inline`          | `false` renders the story in an iframe of its own (default `true`)                                            |
| `docs.story.height`          | The story's minimum height, or its iframe's height (default `100px`)                                          |
| `docs.theme`                 | The page's theme, for example `themes.dark` from `@soroe/soroe/theming`; else light or dark as the catalog is |
| `docs.disable`               | Leaves the story off the page                                                                                 |
| `docs.controls`              | `include`, `exclude` and `sort` for the args table                                                            |
| `docs.argTypes`              | The same for the `<ArgTypes>` block in MDX                                                                    |
| `docs.extractArgTypes`       | Returns the argTypes of a component, replacing docgen                                                         |
| `docs.toc`                   | A table of contents beside the page ([Doc blocks](./doc-blocks.md))                                           |
| `docs.translate`             | Titles, names and descriptions in the reader's language ([below](#in-more-than-one-language))                 |

To write the page yourself instead, create an MDX file with `<Meta of={…} />` for the same stories
(see [MDX](./mdx.md)); it replaces the generated page.

A custom page template (`parameters.docs.page`) works with React blocks, see
[Doc blocks](./doc-blocks.md#your-own-blocks-in-react).

Use an iframe for stories that need a page to themselves: `position: fixed` overlays, media queries,
or styles that would leak into the docs page.

```tsx file=src/components/Button.stories.tsx project=iframe
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  parameters: { docs: { story: { inline: false, height: '300px' } } },
} satisfies Meta<typeof Button>;
export default meta;

export const Primary: StoryObj<typeof meta> = { args: { primary: true } };
```

## In more than one language

_Added after 0.1.0-alpha.5 ([what's new](../whats-new.md)). Storybook has nothing like it._

`parameters.docs.translate` replaces the words of the docs pages with those of the language chosen in the
toolbar. The page is drawn again when the language changes. Return `undefined` to keep a text as it is:

```ts file=.soroe/preview.ts project=translate
import type { Preview } from '@soroe/soroe';

const JAPANESE: Record<string, string> = {
  'component components-button': 'A button, in Japanese',
  'story components-button--disabled': 'Its disabled state, in Japanese',
};

export default {
  parameters: {
    docs: {
      translate: (
        { kind, id }: { kind: string; id: string },
        { globals }: { globals: Record<string, unknown> },
      ) => (globals['locale'] === 'ja' ? JAPANESE[`${kind} ${id}`] : undefined),
    },
  },
} satisfies Preview;
```

The first argument is the text:

| Key    | Value                                                                                                                                                                                                                                                                    |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `kind` | `'title'` (one part of it), `'name'` (of a story), `'subtitle'`, `'component'`, `'story'` or `'arg'` (their description), `'option'` (a label in `control.labels`), `'category'` (`table.category` or `table.subcategory`), `'toc'` (the title of the table of contents) |
| `id`   | The component's id, the story's id, for an arg `components-button--size`, for an option `components-button--size--small`, for a category `components-button--size--category` (or `--subcategory`), for `'toc'` the docs page's id                                        |
| `text` | The text without a translation. A description that comes from a comment is HTML, so look those up by `id`                                                                                                                                                                |

Return Markdown for descriptions. `**bold**`, `` `code` ``, links and lists work; in the args table lists do not.
The Controls panel shows the translated descriptions, labels and categories of args too.

For the sidebar, see [Custom labels](../configure/sidebar-and-urls.md#custom-labels), for pages in MDX
[Pages in more than one language](./mdx.md#pages-in-more-than-one-language).
