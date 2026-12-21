# Controls

The Controls panel shows a form for a story's args. Changing a value re-renders the story with it,
without remounting, and records it in the URL. Use it to try edge cases (an empty label, a long one)
without writing a story for each.

## Inferred controls

Each arg gets a control based on its value:

| Value                          | Control                                       |
| ------------------------------ | --------------------------------------------- |
| boolean                        | toggle                                        |
| number                         | number input                                  |
| string                         | text input                                    |
| string that looks like a color | color picker                                  |
| `Date`                         | date picker                                   |
| object or array                | JSON editor                                   |
| function (`fn()` spies)        | none (logged in Actions)                      |
| arg with `options`             | radio buttons up to 4 options, a select above |

Controls come from the args' values and from `argTypes`: web-catalog does not read your component's
TypeScript types. An optional prop with no value in `args` has no control until you describe it in
`argTypes`.

## Choosing controls with argTypes

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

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
`inline-check`. `labels` renames options in the UI. `control: false` hides an arg's control.

- **Groups**: `table.category` groups rows under a heading.
- **Conditional rows**: `if: { arg: 'name' }` shows the control only when that arg is truthy; add
  `truthy: false`, `exists`, `eq` or `neq` to refine, or test a global with `{ global: 'theme', eq: 'dark' }`.
- **Mapping**: `mapping` turns an option key into the value passed to the story (see
  [Args](../writing-stories/args.md#mapping-to-complex-values)).

The full list of `argTypes` fields is in the [ArgTypes reference](../api/arg-types.md).

## Not yet supported

`parameters.controls` (`include`, `exclude`, `sort`, `expanded`, `matchers`, `disable`) is not read yet,
and controls cannot save their values as a new story from the UI. To hide a control, use
`argTypes.<name>.control: false` or `table: { disable: true }`.
