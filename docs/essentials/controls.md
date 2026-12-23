# Controls

The Controls panel shows a form for a story's args. Changing a value re-renders the story with it,
without remounting, and records it in the URL. Use it to try edge cases (an empty label, a long one)
without writing a story for each.

![The Controls panel of a Button story, with a text input for the label, radio buttons for the variant and a select for the size](../images/controls.png)

<video src="../images/controls.mp4" controls muted loop playsinline preload="metadata" aria-label="Typing a new label and choosing other variants in the Controls panel: the button changes at once"></video>

## Inferred controls

Each arg gets a control based on its value:

| Value                          | Control                                       |
| ------------------------------ | --------------------------------------------- |
| boolean                        | toggle                                        |
| number                         | number input                                  |
| string                         | text input                                    |
| string that looks like a color | color picker                                  |
| `Date`                         | date and time picker                          |
| object or array                | tree editor, with a button for the JSON text  |
| function (`fn()` spies)        | none (logged in Actions)                      |
| arg with `options`             | radio buttons up to 4 options, a select above |

Like Storybook, Soroe also reads the props of the meta's `component` (docgen), so a prop with
no value in `args` still gets a control from its type: a union of string literals such as
`'sm' | 'md' | 'lg'` becomes radio buttons (up to 5 values, a select above), and so do a TypeScript
`enum` and a union that includes `null`, such as `boolean | null`. `boolean` becomes a toggle,
`number` and `string` inputs, objects and arrays the tree editor, and functions none. See
[Docgen](../writing-docs/autodocs.md#docgen) for what is read. `argTypes` you write always win.

An object or an array is shown as a tree, as in Storybook. Click a value to edit it in place: what you
type is read as JSON (`41`, `true`, `null`, `["a"]`), and as text where it is not JSON. The **+** button
of an object or array adds an entry, the bin button removes one, and the pencil button switches to the
whole value as JSON text and back.

## Choosing controls with argTypes

![The Controls panel of a banner at the right: a text field, a slider, checkboxes, an object editor, a color field with swatches, radio buttons, a switch and a date field, in three groups](../images/controls-kinds.webp)

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button', primary: false, size: 'medium' },
  argTypes: {
    size: { control: 'inline-radio', options: ['small', 'medium', 'large'] },
    backgroundColor: { control: { type: 'color', presetColors: ['#3d4fd6', '#e5484d'] } },
    label: { description: 'Text inside the button', table: { category: 'Content' } },
    disabled: { control: 'boolean', table: { category: 'State' } },
    // Shown only when another arg matches
    primary: { if: { arg: 'disabled', truthy: false } },
  },
} satisfies Meta<typeof Button>;

export default meta;
export const Playground: StoryObj<typeof meta> = {};
```

Control types: `text`, `number`, `range` (with `min`, `max`, `step`), `boolean`, `color` (with
`presetColors`), `date`, `object`, `select`, `multi-select`, `radio`, `inline-radio`, `check`,
`inline-check`, `file` (with `accept`; the arg gets the picked files as an array of object URLs).
`labels` renames options in the UI. `control: false` hides an arg's control.

- **Groups**: `table.category` groups rows under a heading, and `table.subcategory` adds a second
  heading inside it.
- **Read-only rows**: `table.readonly` shows the control and keeps it from being changed.
- **Args without a value**: a boolean, number, string or object arg that has no value shows a button
  ("Set boolean", "Set number", "Set string", "Set object") instead of an input, so that "not set" and
  `false` can be told apart, as in Storybook. Pressing it sets `false`, `0`, `''` or `{}` (`[]` for an
  array). A `range` without a
  value starts at its minimum and shows `--`.
- **Conditional rows**: `if: { arg: 'name' }` shows the control only when that arg is truthy; add
  `truthy: false`, `exists`, `eq` or `neq` to refine, or test a global with `{ global: 'theme', eq: 'dark' }`.
- **Mapping**: `mapping` turns an option key into the value passed to the story (see
  [Args](../writing-stories/args.md#mapping-to-complex-values)).

The full list of `argTypes` fields is in the [ArgTypes reference](../api/arg-types.md).

## Configuring the panel

`parameters.controls` changes how the panel looks for a story, a component or the whole catalog:

```tsx file=src/components/ConfiguredControls.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  title: 'Controls/Configured',
  component: Button,
  args: { label: 'Save', primary: true, backgroundColor: '#3d4fd6' },
  parameters: {
    controls: {
      // Show the Description and Default columns too
      expanded: true,
      // 'alpha' or 'requiredFirst'
      sort: 'alpha',
      // Names, or a regular expression
      exclude: /^on[A-Z]/,
      // Arg names that get a color or date control when nothing else is set
      matchers: { color: /(background|color)$/i, date: /Date$/ },
      // Swatches for every color control
      presetColors: ['#3d4fd6', '#e5484d', { color: '#16161d', title: 'Ink' }],
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

| Key                 | Effect                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------- |
| `expanded`          | `true` shows each arg's description and default value                                       |
| `sort`              | `'none'` (default, the order of `argTypes` and `args`), `'alpha'`, `'requiredFirst'`        |
| `include`           | Only these args get a row: an array of names or a regular expression                        |
| `exclude`           | These args get no row: an array of names or a regular expression                            |
| `matchers`          | `{ color, date }` regular expressions matched against arg names                             |
| `presetColors`      | Swatches for color controls that don't set their own                                        |
| `disableSaveFromUI` | `true` hides the buttons that [save changes to the file](#saving-changes-to-the-story-file) |
| `disable`           | `true` turns the panel off for the story                                                    |

To hide one control, use `argTypes.<name>.control: false` or `table: { disable: true }`.

## Saving changes to the story file

![After a change in the Controls panel, a bar at the bottom offers Update story, Create new story and Reset](../images/save-story.webp)

In `soroe dev`, a bar appears at the bottom of the panel once a value differs from the story's args:

- **Update story** writes the changed values to the `args` of the story in its file.
- **Create new story** asks for an export name and adds a copy of the story, with the values you
  see, at the end of the same file. The catalog then opens it.
- **Reset** goes back to the values in the file.

Only the args are rewritten: comments, JSX and `fn()` spies in the story stay as you wrote them. If
the project has [Prettier](https://prettier.io) and a Prettier configuration, the file is formatted
with it.

Some stories are left alone, and a message says why. For example, `args` must be an object written in
the story itself (not `args: Primary.args`), and a new story can only be made from a story object,
not from a CSF 2 function. Functions and elements cannot be typed into a control, so they are never
written.

To hide the bar, set `parameters.controls.disableSaveFromUI` to `true` for a story, a component or,
in the preview file, the whole catalog. A built catalog never shows it.
