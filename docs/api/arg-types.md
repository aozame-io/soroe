# ArgTypes

`argTypes` describe args: how the Controls panel edits them, and how docs pages list them. Set them on
the meta, a story or the preview; they merge per arg and per field.

| Field                        | Meaning                                                                                         |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `control`                    | A control type, `{ type, min, max, step, presetColors, labels, accept }`, or `false` to hide it |
| `options`                    | Allowed values, for `select`, `radio` and `check` controls                                      |
| `mapping`                    | Option key → value passed to the story                                                          |
| `if`                         | `{ arg \| global, truthy?, exists?, eq?, neq? }`: show only when it matches                     |
| `description`                | Markdown shown in the args table                                                                |
| `name`                       | Display name                                                                                    |
| `type`                       | `'string'` or `{ name, required }`                                                              |
| `action`                     | Log calls under this name in the Actions panel                                                  |
| `table.category`             | Group heading in the table and the Controls panel                                               |
| `table.type.summary`         | Type shown in the table                                                                         |
| `table.defaultValue.summary` | Default shown in the table                                                                      |
| `table.subcategory`          | A second heading, inside its category                                                           |
| `table.readonly`             | Show the control, and keep it from being changed                                                |
| `table.disable`              | Hide the row                                                                                    |

Control types: `text`, `number`, `range`, `boolean`, `color`, `date`, `object`, `select`,
`multi-select`, `radio`, `inline-radio`, `check`, `inline-check`, `function`, `file`.

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = {
  component: Button,
  args: { label: 'Button' },
  argTypes: {
    size: {
      control: 'radio',
      options: ['small', 'medium', 'large'],
      description: 'How much room the button takes',
      table: { category: 'Appearance', defaultValue: { summary: 'medium' } },
    },
    backgroundColor: { control: 'color', table: { category: 'Appearance' } },
    onClick: { action: 'clicked', table: { category: 'Events' } },
  },
} satisfies Meta<typeof Button>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
```

The component's props become arg types by themselves ([Docgen](../writing-docs/autodocs.md#docgen)), and args
without one get a control from their value ([Controls](../essentials/controls.md#inferred-controls)). Write
what these do not cover: your `argTypes` take precedence.
