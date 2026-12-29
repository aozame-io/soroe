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
| function (`fn()` spies)        | logged in Actions, and a field for JavaScript |
| arg with `options`             | radio buttons up to 4 options, a select above |

Like Storybook, Soroe also reads the props of the meta's `component` (docgen), so a prop with
no value in `args` still gets a control from its type: a union of string literals such as
`'sm' | 'md' | 'lg'` becomes radio buttons (up to 5 values, a select above), and so do a TypeScript
`enum`, a union that includes `null`, such as `boolean | null`, and a union made from an `as const` list or
object, such as `(typeof SIZES)[number]` or `keyof typeof tones`, also when that constant is in another
file. `boolean` becomes a toggle,
`number` and `string` inputs, objects and arrays the tree editor, and functions a field for JavaScript. See
[Docgen](../writing-docs/autodocs.md#docgen) for what is read. `argTypes` you write always win.

An object or an array is shown as a tree, as in Storybook. Click a value to edit it in place: what you
type is read as JSON (`41`, `true`, `null`, `["a"]`), and as text where it is not JSON. The **+** button
of an object or array adds an entry, the bin button removes one, and the pencil button switches to the
whole value as JSON text and back.

## Writing JavaScript for a function

A function arg such as `onClick` has a **Write JavaScript** button. It opens a field with an empty function, and
the story uses what you write there as soon as you stop typing:

```js nocheck
(event) => {
  event.currentTarget.textContent = 'Saved';
};
```

- The calls are still listed in [Actions](./actions.md), and a `fn()` spy still records them.
- The code is colored. <kbd>Tab</kbd> adds two spaces, <kbd>Shift</kbd>+<kbd>Tab</kbd> takes them away, and a new line keeps the
  indentation. To leave the field with the keyboard, press <kbd>Esc</kbd>, then <kbd>Tab</kbd>.
- **Back to the original** gives the arg the story's own function again. The undo of your browser works step by step.
- A mistake in the code, and an error when it is called, are shown under the field. The component stays on the page: the call
  returns `undefined` instead. To see how a component handles a failure, return a rejected promise (`async () => { throw new Error('no') }`).
- Write JavaScript, not TypeScript or JSX. The code can use what the page has (`document`, `fetch`, `console`), but not the imports
  of the story file.
- The code is never put in the URL, so that opening a link cannot run someone else's code. It is gone when you
  open another story or reload the page. Copy it into the story to keep it.
- A page with a Content-Security-Policy that forbids `unsafe-eval` cannot run the code, and the field says so.

`control: false` takes the button away, and `table: { readonly: true }` as well.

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
`inline-check`, `function`, `file` (with `accept`; the arg gets the picked files as an array of object URLs).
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

| Key            | Effect                                                                               |
| -------------- | ------------------------------------------------------------------------------------ |
| `expanded`     | `true` shows each arg's description and default value                                |
| `sort`         | `'none'` (default, the order of `argTypes` and `args`), `'alpha'`, `'requiredFirst'` |
| `include`      | Only these args get a row: an array of names or a regular expression                 |
| `exclude`      | These args get no row: an array of names or a regular expression                     |
| `matchers`     | `{ color, date }` regular expressions matched against arg names                      |
| `presetColors` | Swatches for color controls that don't set their own                                 |
| `disable`      | `true` turns the panel off for the story                                             |

To hide one control, use `argTypes.<name>.control: false` or `table: { disable: true }`.
