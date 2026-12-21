# Accessibility tests

Every story is checked with [axe-core](https://github.com/dequelabs/axe-core) after it renders (and
after its play function, so the checked state is the final one). Violations appear in the
**Accessibility** panel, with the affected elements and a link to the rule's explanation. axe-core ships inside
web-catalog and is loaded only when a check runs.

## Failing tests on violations

`parameters.a11y.test` decides what a violation means:

| Value              | Effect                                                     |
| ------------------ | ---------------------------------------------------------- |
| `'todo'` (default) | Reported in the panel and in test output, never fails      |
| `'error'`          | Fails the story in `web-catalog test`, Vitest and bun test |
| `'off'`            | No check, axe-core is not loaded                           |

```tsx file=.web-catalog/preview.tsx
import type { Preview } from 'web-catalog';

const preview: Preview = {
  parameters: {
    a11y: {
      test: 'error',
      // Switch single axe rules off (or on)
      rules: { region: { enabled: false } },
    },
  },
};

export default preview;
```

```tsx file=src/components/Button.stories.tsx
import type { Meta, StoryObj } from 'web-catalog';

import { Button } from './Button';

const meta = { component: Button, args: { label: 'Button' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { primary: true } };

// Known problem: report it, but do not fail CI yet
export const LowContrast: Story = {
  args: { backgroundColor: '#dddddd' },
  parameters: { a11y: { test: 'todo' } },
};
```

## Configuring axe

| Key            | Meaning                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------- |
| `a11y.test`    | `'todo'`, `'error'` or `'off'`, as above                                                 |
| `a11y.config`  | Passed to `axe.configure()` (`rules: [{ id, enabled }]` and the rest)                    |
| `a11y.options` | Passed to `axe.run()`, such as `runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] }` |
| `a11y.context` | What to check: a selector, or `{ include, exclude }`                                     |
| `a11y.rules`   | `{ '<rule id>': { enabled: false } }` switches rules off (or back on)                    |
| `a11y.disable` | `true` skips the check, like `test: 'off'`                                               |

As in Storybook, the check covers the page without web-catalog's own elements, and the `region` rule
is off (a story is not a whole page).

**Not yet supported:** the panel's passes and incomplete lists.

## Seeing the problem

In the Accessibility panel, the eye button outlines every failing element on the canvas; click an
outline for a menu with the rule and how to fix it. "Jump to element" scrolls the canvas to it.

The **vision simulator** in the toolbar shows the story as people with low vision or color blindness
might see it: blurred, reduced contrast, deuteranopia, protanopia, tritanopia, achromatopsia and
grayscale. It sets the `vision` global, so it can be pinned in a story with
`globals: { vision: 'deuteranopia' }`.
