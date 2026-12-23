# Code panel

The **Code** tab of the addon panel, and the "Show code" toggle under stories on docs pages, show the
story's source with syntax highlighting and line numbers.

![The Code panel under a button story, with the JSX of the story and a Copy button](../images/code-panel.webp)

## What is shown

By default (`type: 'auto'`), a story without its own `render` function is shown as markup generated
from its current args, such as `<Button label="Save" primary />`, which follows the controls as you
change them. Stories with a `render` function, and renderers that cannot generate markup, show the
story as written in the file. Change this with `parameters.docs.source`:

| Key         | Meaning                                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------------------------- |
| `code`      | Show this string as is                                                                                      |
| `type`      | `'code'` (the source as written), `'dynamic'` (generated from the current args) or `'auto'`                 |
| `transform` | `(code, context) => string`, may be async: rewrite what is shown                                            |
| `language`  | Highlighting and label (default `tsx`)                                                                      |
| `format`    | `false` keeps the original indentation                                                                      |
| `dark`      | `true` shows the code on docs pages in the dark theme, `false` in the light one (default: the page's theme) |

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AsWritten: Story = {
  parameters: { docs: { source: { type: 'code' } } },
};

export const Simplified: Story = {
  args: { primary: true },
  parameters: {
    docs: {
      source: { transform: (code: string) => code.replaceAll('primary={true}', 'primary') },
    },
  },
};

export const HandWritten: Story = {
  parameters: {
    docs: { source: { code: '<Button label="Button" />', language: 'html' } },
  },
};
```

## Hiding the tab

Set `parameters.docs.codePanel: false` on a story, a meta or the preview to leave out the Code tab.
